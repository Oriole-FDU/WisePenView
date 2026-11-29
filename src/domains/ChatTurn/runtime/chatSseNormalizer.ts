import { type EventSourceMessage, EventSourceParserStream } from 'eventsource-parser/stream';

import { isApiResponseEnvelope } from '@/apis/runtimeContract';
import { createError, FRONTEND_CLIENT_ERROR, FRONTEND_NETWORK_ERROR } from '@/utils/error';

import { ChatSseEventDataApiSchema } from '../apis/ChatStreamApi.schema';

const CHAT_SSE_MAX_EVENT_SIZE = 8 * 1024 * 1024;

// 后端把固定业务提示和供应商异常放在同一个字段，只映射已知文案。
const chatErrorCodes = new Map<string, number>([
  ['本轮对话已被用户取消', FRONTEND_NETWORK_ERROR.CANCELED],
  ['未登录', 401],
  ['未授权', FRONTEND_CLIENT_ERROR.ACCESS_DENIED],
  ['目标会话不存在', 40001],
  ['对话上下文超出模型限制', 40002],
  ['Agent 不存在或未发布', 40003],
  ['当前会话已有正在运行的对话', 40006],
  ['当前会话没有正在运行的对话', 40007],
  ['当前余额或额度不足，无法使用付费模型', 40008],
  ['模型不存在', 40021],
  ['当前模型不支持图片输入', 40028],
  ['当前对话运行租约已失效', FRONTEND_CLIENT_ERROR.CHAT_STREAM_INTERRUPTED],
  ['本轮对话已被取消或运行租约已失效', FRONTEND_CLIENT_ERROR.CHAT_STREAM_INTERRUPTED],
]);

function createChatStreamError(message: string | null) {
  const code = chatErrorCodes.get(message ?? '') ?? FRONTEND_CLIENT_ERROR.CHAT_STREAM_FAILED;
  return createError({
    code,
    source: code === FRONTEND_NETWORK_ERROR.CANCELED ? 'network' : 'api',
    meta: { context: 'chat' },
  });
}

type BackendToolApprovalRequestEvent = {
  type: 'data-tool-approval-request';
  approvalId: string;
  toolCallId: string;
  toolName: string;
  input: unknown;
};

type BackendToolExecutionErrorEvent = {
  type: 'data-tool-execution-error';
  toolCallId: string;
  errorText: string;
};

type BackendToolExecutionDeniedEvent = {
  type: 'data-tool-execution-denied';
  toolCallId: string;
};

function isToolApprovalRequestEvent(
  value: Record<string, unknown>
): value is BackendToolApprovalRequestEvent {
  return (
    value.type === 'data-tool-approval-request' &&
    typeof value.approvalId === 'string' &&
    typeof value.toolCallId === 'string' &&
    typeof value.toolName === 'string'
  );
}

function isToolExecutionErrorEvent(
  value: Record<string, unknown>
): value is BackendToolExecutionErrorEvent {
  return (
    value.type === 'data-tool-execution-error' &&
    typeof value.toolCallId === 'string' &&
    typeof value.errorText === 'string'
  );
}

function isToolExecutionDeniedEvent(
  value: Record<string, unknown>
): value is BackendToolExecutionDeniedEvent {
  return value.type === 'data-tool-execution-denied' && typeof value.toolCallId === 'string';
}

/**
 * 后端为高危工具发送扁平 data-* 事件，AI SDK 6 要求 data-* 使用 data 字段。
 * 在传输边界转换成 SDK 标准工具事件，审批说明统一由前端文案展示。
 */
export function normalizeChatSseData(data: string): string[] {
  if (data === '[DONE]') return [data];

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw createError({
      code: FRONTEND_NETWORK_ERROR.INVALID_RESPONSE,
      source: 'http',
      message: '聊天流事件不是合法 JSON',
    });
  }
  const validation = ChatSseEventDataApiSchema.safeParse(parsed);
  if (!validation.success) {
    throw createError({
      code: FRONTEND_NETWORK_ERROR.INVALID_RESPONSE,
      source: 'http',
      message: '聊天流事件契约不匹配',
      meta: {
        issues: validation.error.issues.map((issue) => ({
          path: issue.path.join('.') || '$',
          code: issue.code,
        })),
      },
    });
  }
  const event = validation.data;
  if (typeof event === 'string') return [data];

  if (event.type === 'error') {
    if (typeof event.errorText === 'string') throw createChatStreamError(event.errorText);
    throw createError({ code: FRONTEND_NETWORK_ERROR.INVALID_RESPONSE, source: 'http' });
  }

  if (isToolApprovalRequestEvent(event)) {
    return [
      JSON.stringify({
        type: 'tool-approval-request',
        approvalId: event.approvalId,
        toolCallId: event.toolCallId,
      }),
      JSON.stringify({
        type: 'data-tool-approval-request',
        data: {
          approvalId: event.approvalId,
          toolCallId: event.toolCallId,
          toolName: event.toolName,
          input: event.input,
        },
      }),
    ];
  }

  if (isToolExecutionErrorEvent(event)) {
    return [
      JSON.stringify({
        type: 'tool-output-error',
        toolCallId: event.toolCallId,
        errorText: event.errorText,
      }),
    ];
  }

  if (isToolExecutionDeniedEvent(event)) {
    return [
      JSON.stringify({
        type: 'tool-output-denied',
        toolCallId: event.toolCallId,
      }),
    ];
  }

  return [data];
}

function encodeSseMessage(message: EventSourceMessage, data: string): string {
  const lines: string[] = [];
  if (message.event) lines.push(`event: ${message.event}`);
  if (message.id) lines.push(`id: ${message.id}`);
  for (const line of data.split('\n')) lines.push(`data: ${line}`);
  return `${lines.join('\n')}\n\n`;
}

export async function normalizeChatSseResponse(response: Response): Promise<Response> {
  if (response.status === 204) return response;

  const { status } = response;
  const accessDenied = status === 401 || status === 403;
  const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
  if (!accessDenied && contentType === 'application/json') {
    const body: unknown = await response.json().catch((error: unknown) => {
      if (!(error instanceof SyntaxError)) throw error;
    });
    if (isApiResponseEnvelope(body) && body.code !== 200) {
      throw createChatStreamError(body.msg);
    }
  }

  if (!response.ok || !response.body || contentType !== 'text/event-stream') {
    if (!response.bodyUsed) void response.body?.cancel().catch(() => undefined);
    let code: number = FRONTEND_NETWORK_ERROR.INVALID_RESPONSE;
    if (status === 401) code = status;
    else if (status === 403) code = FRONTEND_CLIENT_ERROR.ACCESS_DENIED;
    else if (!response.ok) code = FRONTEND_NETWORK_ERROR.HTTP;
    throw createError({
      code,
      source: 'http',
      meta: { httpStatus: status, context: 'chat' },
    });
  }

  const normalizedBody = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(
      new EventSourceParserStream({
        onError: () => {
          throw createError({ code: FRONTEND_NETWORK_ERROR.INVALID_RESPONSE, source: 'http' });
        },
        maxBufferSize: CHAT_SSE_MAX_EVENT_SIZE,
      })
    )
    .pipeThrough(
      new TransformStream<EventSourceMessage, string>({
        transform(message, controller) {
          for (const data of normalizeChatSseData(message.data)) {
            controller.enqueue(encodeSseMessage(message, data));
          }
        },
      })
    )
    .pipeThrough(new TextEncoderStream());

  return new Response(normalizedBody, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

import type { ChatAddToolApproveResponseFunction, ChatStatus } from 'ai';
import { useState } from 'react';

import type { WisePenUIMessage } from '@/domains/ChatSession';
import type { ToolApprovalStatusRequest } from '@/domains/ChatTurn';
import { reportError } from '@/utils/error';

import { listToolApprovalRequests } from './toolApprovalModel';

interface UseChatToolApprovalOptions {
  sessionId?: string;
  messages: readonly WisePenUIMessage[];
  status: ChatStatus;
  addToolApprovalResponse: ChatAddToolApproveResponseFunction;
  /** 活动轮次仍在等待时直接提交审批结果，不重建 SSE。 */
  respond: (sessionId: string, toolApprovalStatus: ToolApprovalStatusRequest[]) => Promise<void>;
  /** 等待超时、轮次已挂起时，提交审批结果并恢复 SSE。 */
  recover: (toolApprovalStatus: ToolApprovalStatusRequest[]) => Promise<void>;
}

/**
 * 审批域：一轮对话中工具审批请求的挂起状态与决定。
 *
 * 只读消息与运行状态，决定收敛后按轮次生命周期响应或恢复；不持有会话与历史。
 */
export function useChatToolApproval({
  sessionId,
  messages,
  status,
  addToolApprovalResponse,
  respond,
  recover,
}: UseChatToolApprovalOptions) {
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const requests = listToolApprovalRequests(messages);
  const pendingRequest = sessionId
    ? requests.find((request) => decisions[request.toolCallId] === undefined)
    : undefined;
  const turnActive = status === 'submitted' || status === 'streaming';

  /** 记录审批决定；收齐后优先响应活动轮次，仅在等待超时后恢复挂起轮次 */
  const decide = (toolCallId: string, approved: boolean) => {
    if (!sessionId || submitting) return;

    const pendingToolCallIds = requests.map((request) => request.toolCallId);
    if (!pendingToolCallIds.includes(toolCallId)) return;

    const nextDecisions = { ...decisions, [toolCallId]: approved };
    setDecisions(nextDecisions);
    if (pendingToolCallIds.some((pendingId) => nextDecisions[pendingId] === undefined)) return;

    const toolApprovalStatus = pendingToolCallIds.map((pendingId) => ({
      tool_call_id: pendingId,
      approved: nextDecisions[pendingId] ?? false,
    }));
    setSubmitting(true);
    const submission = turnActive
      ? respond(sessionId, toolApprovalStatus)
      : recover(toolApprovalStatus);
    void submission
      .then(async () => {
        await Promise.all(
          requests.map((request) =>
            Promise.resolve(
              addToolApprovalResponse({
                id: request.approvalId,
                approved: nextDecisions[request.toolCallId] ?? false,
              })
            )
          )
        );
      })
      .catch((error) => {
        reportError(error, { operation: turnActive ? 'chat.respond' : 'chat.recover' });
      })
      .finally(() => {
        setSubmitting(false);
        setDecisions((current) =>
          Object.fromEntries(
            Object.entries(current).filter(([id]) => !pendingToolCallIds.includes(id))
          )
        );
      });
  };

  return {
    decide,
    pending: pendingRequest,
    submitting,
  };
}

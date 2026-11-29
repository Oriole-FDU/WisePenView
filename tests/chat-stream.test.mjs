import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Chat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { listToolApprovalRequests } from './src/components/business/Chat/_hooks/toolApprovalModel';
      export { normalizeChatSseResponse } from './src/domains/ChatTurn/runtime/chatSseNormalizer';
      export { parseErrorMessage } from './src/utils/error/parseErrorMessage';
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  tsconfig: 'tsconfig.app.json',
  write: false,
});
const { listToolApprovalRequests, normalizeChatSseResponse, parseErrorMessage } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);

const streamResponse = (...frames) =>
  new Response(
    frames.map((frame) => `data: ${JSON.stringify(frame)}\n\n`).join('') + 'data: [DONE]\n\n',
    { headers: { 'content-type': 'text/event-stream; charset=utf-8' } }
  );

test('聊天流在终止错误之前保留已收到的回复', async () => {
  const chat = new Chat({
    transport: new DefaultChatTransport({
      fetch: () =>
        normalizeChatSseResponse(
          streamResponse(
            { type: 'start', messageId: 'assistant-message' },
            { type: 'text-start', id: 'part' },
            { type: 'text-delta', id: 'part', delta: '已收到' },
            { type: 'error', errorText: '当前对话运行租约已失效' }
          )
        ),
    }),
  });
  await chat.sendMessage({ text: '你好' });
  assert.equal(chat.error?.code, 208);
  assert.equal(chat.messages.at(-1).parts[0].text, '已收到');
});

test('最新版 AI SDK 6 保留工具审批描述符', async () => {
  const approvalDescriptor = {
    title: '删除文件',
    toolName: 'delete_file',
    toolDesc: '删除指定文件',
    input: { path: '/tmp/example' },
    reason: '用户要求删除临时文件',
  };
  const chat = new Chat({
    transport: new DefaultChatTransport({
      fetch: () =>
        normalizeChatSseResponse(
          streamResponse(
            { type: 'start', messageId: 'assistant-message' },
            {
              type: 'tool-input-available',
              toolCallId: 'tool-call',
              toolName: 'delete_file',
              title: '删除文件',
              input: approvalDescriptor.input,
            },
            {
              type: 'tool-approval-request',
              approvalId: 'tool-call',
              toolCallId: 'tool-call',
              approvalDescriptor,
              reason: approvalDescriptor.reason,
            },
            { type: 'finish' }
          )
        ),
    }),
  });

  await chat.sendMessage({ text: '删除临时文件' });

  const toolPart = chat.messages.at(-1).parts.find((part) => part.type === 'tool-delete_file');
  assert.equal(toolPart?.state, 'approval-requested');
  assert.deepEqual(toolPart?.approval?.descriptor, approvalDescriptor);
  assert.deepEqual(listToolApprovalRequests(chat.messages), [
    {
      approvalId: 'tool-call',
      toolCallId: 'tool-call',
      name: '删除文件',
      input: approvalDescriptor.input,
      reason: approvalDescriptor.reason,
    },
  ]);
});

test('聊天传输在 SDK 消费前识别已知错误并隔离未知响应正文', async () => {
  const privateText = 'fixture-response-body';
  const cases = [
    [
      streamResponse({ type: 'error', errorText: '本轮对话已被用户取消' }),
      12,
      '本轮对话已被用户取消',
    ],
    [
      streamResponse({ type: 'error', errorText: '当前模型不支持图片输入' }),
      40028,
      '当前模型不支持图片输入',
    ],
    [
      streamResponse({ type: 'error', errorText: '本轮对话已被取消或运行租约已失效' }),
      208,
      '当前对话已中断，请重试',
    ],
    [streamResponse({ type: 'error', errorText: privateText }), 207, '对话生成失败，请重试'],
    [Response.json({ code: 500, msg: '目标会话不存在', data: null }), 40001, '目标会话不存在'],
    [
      Response.json({ code: 500, msg: '目标会话不存在', data: null }, { status: 401 }),
      401,
      '请先登录',
    ],
    [Response.json({ code: 500, msg: '未登录', data: null }, { status: 403 }), 206, '无权访问'],
    [new Response(privateText, { status: 502 }), 15, '请求失败，请稍后重试'],
    [streamResponse({ type: 'error' }), 16, '服务器响应格式异常，请稍后重试'],
    [
      new Response(`data: ${privateText}\n\n`, {
        headers: { 'content-type': 'text/event-stream' },
      }),
      16,
      '服务器响应格式异常，请稍后重试',
    ],
  ];

  for (const [response, code, message] of cases) {
    const errors = [];
    const chat = new Chat({
      transport: new DefaultChatTransport({ fetch: () => normalizeChatSseResponse(response) }),
      onError: (error) => errors.push(error),
    });

    await chat.sendMessage({ text: '你好' });
    assert.equal(chat.status, 'error');
    assert.equal(errors.length, 1);
    const [error] = errors;
    assert.equal(error.code, code);
    assert.equal(parseErrorMessage(error), message);
    assert.equal(error.cause, undefined);
    assert.doesNotMatch(error.stack, /fixture-response-body/);
  }

  const chat = new Chat({
    transport: new DefaultChatTransport({
      fetch: () => normalizeChatSseResponse(new Response(null, { status: 204 })),
    }),
  });
  await chat.resumeStream();
  assert.equal(chat.status, 'ready');
  assert.equal(chat.error, undefined);
});

import { getToolName, isToolUIPart } from 'ai';

import type { WisePenUIMessage } from '@/domains/ChatSession';

interface ToolApprovalRequest {
  approvalId: string;
  toolCallId: string;
  name: string;
  input: unknown;
  reason?: string;
}

function getRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** 按消息顺序收集待审批工具，同一调用只进入一次审批队列。 */
export function listToolApprovalRequests(
  messages: readonly WisePenUIMessage[]
): ToolApprovalRequest[] {
  const requests: ToolApprovalRequest[] = [];
  const seenIds = new Set<string>();

  for (const message of messages) {
    for (const part of message.parts) {
      if (!isToolUIPart(part) || part.state !== 'approval-requested') continue;
      if (seenIds.has(part.toolCallId)) continue;

      const descriptor = getRecord(part.approval.descriptor);
      const descriptorTitle =
        typeof descriptor?.title === 'string' ? descriptor.title.trim() : undefined;
      const reason = typeof descriptor?.reason === 'string' ? descriptor.reason.trim() : undefined;

      seenIds.add(part.toolCallId);
      requests.push({
        approvalId: part.approval.id,
        toolCallId: part.toolCallId,
        name: part.title?.trim() || descriptorTitle || getToolName(part),
        input: part.input,
        ...(reason ? { reason } : {}),
      });
    }
  }

  return requests;
}

import {
  ChatTurnApi,
  reconnectChatStream as reconnectChatStreamApi,
  streamChatCompletion as streamChatCompletionApi,
  streamChatRecovery as streamChatRecoveryApi,
} from '@domain-apis';

import type { IChatTurnService, ToolApprovalStatusRequest } from './index.type';

const getActiveTurnId = async (sessionId: string): Promise<string | null> =>
  (await ChatTurnApi.getActiveTurn({ session_id: sessionId })).turn_id;

const respondToToolApproval = async (
  sessionId: string,
  toolApprovalStatus: ToolApprovalStatusRequest[]
): Promise<void> => {
  await ChatTurnApi.respondToTurn({
    session_id: sessionId,
    client_tool_results: [],
    tool_approval_status: toolApprovalStatus,
  });
};

const cancelTurn = async (sessionId: string): Promise<void> => {
  await ChatTurnApi.cancelTurn({ session_id: sessionId });
};

export const createChatTurnServices = (): IChatTurnService => ({
  streamChatCompletion: (request, signal) => streamChatCompletionApi(request, signal),
  recoverChatStream: (request, signal) => streamChatRecoveryApi(request, signal),
  reconnectChatStream: (sessionId, signal) =>
    reconnectChatStreamApi({ session_id: sessionId }, signal),
  respondToToolApproval,
  getActiveTurnId,
  cancelTurn,
});

import { feedbackTypeFields } from '@/domains/_shared/apis/feedbackFlags';
import { mockFeedbacks } from '@/domains/_shared/mock/feedback';
import { mockPage, mockResponse } from '@/domains/_shared/mock/response';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

import type { AdminFeedbackApi as RealApi } from '../apis/AdminFeedbackApi';

function findFeedback(id: string) {
  const row = mockFeedbacks.find((item) => item.id === id);
  if (!row)
    throw createError({
      code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
      source: 'client',
      message: '找不到该反馈',
    });
  return row;
}

export const AdminFeedbackApi: typeof RealApi = {
  list({ page, size, status, type }) {
    const rows = mockFeedbacks.filter(
      (row) => (!status || row.status === status) && (!type || row[feedbackTypeFields[type]])
    );
    return mockResponse(mockPage(rows, { page, size }));
  },
  async get({ feedbackId }) {
    return mockResponse(findFeedback(feedbackId));
  },
  async updateStatus({ feedbackId, status }) {
    const feedback = findFeedback(feedbackId);
    feedback.status = status;
    feedback.updateTime = Date.now();
  },
};

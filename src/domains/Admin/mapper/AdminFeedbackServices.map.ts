import { feedbackTypeFields } from '@/domains/_shared/apis/feedbackFlags';
import { FEEDBACK_TYPE } from '@/domains/User';

import type { AdminFeedbackApiModel } from '../apis/AdminFeedbackApi.schema';
import type { AdminFeedback } from '../entity/adminFeedback';

export function mapAdminFeedback(raw: AdminFeedbackApiModel): AdminFeedback {
  const types = FEEDBACK_TYPE.options
    .filter(({ value }) => raw[feedbackTypeFields[value]])
    .map(({ value }) => value);
  return {
    id: raw.id,
    userId: raw.userId,
    content: raw.content,
    contact: raw.contact,
    imageUrl: raw.imageUrl,
    types,
    status: raw.status,
    createTime: raw.createTime,
    updateTime: raw.updateTime,
  };
}

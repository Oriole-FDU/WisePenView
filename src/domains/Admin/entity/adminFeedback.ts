import type { FeedbackType } from '@/domains/User';

import type { FeedbackStatus } from '../enum';

export interface AdminFeedback {
  id: string;
  userId: string | null;
  content: string | null;
  contact: string | null;
  imageUrl: string | null;
  types: FeedbackType[];
  status: FeedbackStatus | null;
  createTime: number | null;
  updateTime: number | null;
}

import type { FeedbackType } from '@/domains/User';

export const feedbackTypeFields = {
  BUG_REPORT: 'bugReport',
  SUGGESTION: 'suggestion',
  CONSULTATION: 'consultation',
  COMPLAINT: 'complaint',
  OTHER: 'other',
} as const satisfies Record<FeedbackType, string>;

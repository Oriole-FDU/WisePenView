import { defineEnum, type EnumValue } from '@/utils/type/enum';

export const FEEDBACK_STATUS = defineEnum([
  'PENDING',
  'PROCESSING',
  'RESOLVED',
  'IGNORED',
  'CLOSED',
] as const);
export type FeedbackStatus = EnumValue<typeof FEEDBACK_STATUS>;

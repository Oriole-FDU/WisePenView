import { z } from 'zod';

import {
  createPageResponseSchema,
  EpochMillisSchema,
  JavaLongIdSchema,
  NullableStringSchema,
  PageApiRequestSchema,
} from '@/apis/schema';
import { FEEDBACK_TYPE } from '@/domains/User';

import { FEEDBACK_STATUS } from '../enum';

const statusSchema = z.enum(FEEDBACK_STATUS.options.map(({ value }) => value));

export const AdminFeedbackApiSchema = z.object({
  id: JavaLongIdSchema,
  userId: JavaLongIdSchema.nullable(),
  content: NullableStringSchema,
  contact: NullableStringSchema,
  imageUrl: NullableStringSchema,
  bugReport: z.boolean().nullable(),
  suggestion: z.boolean().nullable(),
  consultation: z.boolean().nullable(),
  complaint: z.boolean().nullable(),
  other: z.boolean().nullable(),
  status: statusSchema.nullable(),
  createTime: EpochMillisSchema.nullable(),
  updateTime: EpochMillisSchema.nullable(),
});

export const ListAdminFeedbackRequestSchema = PageApiRequestSchema.extend({
  status: statusSchema.optional(),
  type: z.enum(FEEDBACK_TYPE.options.map(({ value }) => value)).optional(),
});
export const ListAdminFeedbackResponseSchema = createPageResponseSchema(AdminFeedbackApiSchema);
export const AdminFeedbackIdRequestSchema = z.strictObject({ feedbackId: JavaLongIdSchema });
export const UpdateAdminFeedbackStatusRequestSchema = AdminFeedbackIdRequestSchema.extend({
  status: statusSchema,
});
export type AdminFeedbackApiModel = z.infer<typeof AdminFeedbackApiSchema>;

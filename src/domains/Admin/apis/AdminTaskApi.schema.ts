import { z } from 'zod';

import {
  createPageResponseSchema,
  EpochMillisSchema,
  JavaLongIdSchema,
  JavaLongStringSchema,
  PageApiRequestSchema,
} from '@/apis/schema';
import { IDENTITY } from '@/domains/User';

import { itemStates, taskStates, taskTypes } from '../entity/task';
const count = JavaLongStringSchema.transform(Number).pipe(
  z.number().int().nonnegative().refine(Number.isSafeInteger)
);
const timing = {
  createTime: EpochMillisSchema,
  startTime: EpochMillisSchema.nullable(),
  finishTime: EpochMillisSchema.nullable(),
};
const paging = PageApiRequestSchema.extend({ size: z.number().int().min(1).max(100) });
export const TaskIdSchema = z.strictObject({ taskId: JavaLongIdSchema });
export const TaskQuerySchema = paging.extend({
  taskId: JavaLongIdSchema.optional(),
  type: z.enum(taskTypes).optional(),
  status: z.enum(taskStates).optional(),
});
export const ItemQuerySchema = paging.extend({
  taskId: JavaLongIdSchema,
  status: z.enum(itemStates).optional(),
});
export const TaskSchema = z.object({
  taskId: JavaLongIdSchema,
  operatorUserId: JavaLongIdSchema,
  type: z.enum(taskTypes),
  status: z.enum(taskStates),
  name: z.string(),
  ...timing,
  totalCount: count,
  pendingCount: count,
  runningCount: count,
  successCount: count,
  failedCount: count,
});
export const TaskPageSchema = createPageResponseSchema(TaskSchema);
const item = z.object({
  taskId: JavaLongIdSchema,
  itemId: JavaLongIdSchema,
  status: z.enum(itemStates),
  ...timing,
  meta: z.union([
    z.object({ username: z.string() }),
    z.object({ targetUserIds: z.array(JavaLongIdSchema).length(1) }),
  ]),
  result: z.object({
    userId: JavaLongIdSchema.optional(),
    targetResourceId: z.string().optional(),
  }),
  errorCode: z.number().int().nullable(),
  errorMessage: z.string().nullable(),
});
export const ItemPageSchema = createPageResponseSchema(item);
const name = z.string().trim().min(1).max(128);
const user = z.strictObject({
  username: z.string().min(1),
  identityType: z.literal([IDENTITY.STUDENT, IDENTITY.TEACHER]),
  realName: z.string().optional(),
  campusNo: z.string().optional(),
  email: z.string().optional(),
});
export const TaskDraftSchema = z.discriminatedUnion('type', [
  z.strictObject({
    name,
    type: z.literal('USER_REGISTER'),
    meta: z.strictObject({ users: z.array(user).min(1) }),
  }),
  z.strictObject({
    name,
    type: z.literal('RESOURCE_FORK'),
    meta: z.strictObject({
      sourceResourceId: z.string().min(1),
      sourceVersion: z.number().int().nonnegative().optional(),
      targetUserIds: z.array(JavaLongIdSchema).min(1),
      targetFolderPath: z.array(z.string().min(1)),
      targetResourceName: z.string().optional(),
      createFolderIfAbsent: z.boolean(),
    }),
  }),
]);

import { defineApiContract } from '@/apis/contract';
import { EmptyApiResponseSchema, JavaLongIdSchema } from '@/apis/schema';

import {
  ItemPageSchema,
  ItemQuerySchema,
  TaskDraftSchema,
  TaskIdSchema,
  TaskPageSchema,
  TaskQuerySchema,
  TaskSchema,
} from './AdminTaskApi.schema';
export const AdminListTasksApiContract = defineApiContract({
  name: 'AdminListTasksApi',
  method: 'GET',
  endpoint: '/system/admin/task/listTasks',
  requestPlacement: 'query',
  transport: 'json',
  request: TaskQuerySchema,
  response: TaskPageSchema,
});
export const AdminGetTaskInfoApiContract = defineApiContract({
  name: 'AdminGetTaskInfoApi',
  method: 'GET',
  endpoint: '/system/admin/task/getTaskInfo',
  requestPlacement: 'query',
  transport: 'json',
  request: TaskIdSchema,
  response: TaskSchema,
});
export const AdminListTaskItemsApiContract = defineApiContract({
  name: 'AdminListTaskItemsApi',
  method: 'GET',
  endpoint: '/system/admin/task/listTaskItems',
  requestPlacement: 'query',
  transport: 'json',
  request: ItemQuerySchema,
  response: ItemPageSchema,
});
export const AdminCreateTaskApiContract = defineApiContract({
  name: 'AdminCreateTaskApi',
  method: 'POST',
  endpoint: '/system/admin/task/createTask',
  requestPlacement: 'body',
  transport: 'json',
  request: TaskDraftSchema,
  response: JavaLongIdSchema,
});
export const AdminStartTaskApiContract = defineApiContract({
  name: 'AdminStartTaskApi',
  method: 'POST',
  endpoint: '/system/admin/task/startTask',
  requestPlacement: 'query',
  transport: 'json',
  request: TaskIdSchema,
  response: EmptyApiResponseSchema,
});
export const AdminStopTaskApiContract = defineApiContract({
  name: 'AdminStopTaskApi',
  method: 'POST',
  endpoint: '/system/admin/task/stopTask',
  requestPlacement: 'query',
  transport: 'json',
  request: TaskIdSchema,
  response: EmptyApiResponseSchema,
});
export const AdminDeleteTaskApiContract = defineApiContract({
  name: 'AdminDeleteTaskApi',
  method: 'DELETE',
  endpoint: '/system/admin/task/deleteTask',
  requestPlacement: 'query',
  transport: 'json',
  request: TaskIdSchema,
  response: EmptyApiResponseSchema,
});

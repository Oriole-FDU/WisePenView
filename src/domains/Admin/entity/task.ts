import type { IDENTITY, IdentityType } from '@/domains/User';

export const taskTypes = ['USER_REGISTER', 'RESOURCE_FORK'] as const;
export const taskStates = [
  'CREATED',
  'PENDING',
  'RUNNING',
  'PAUSING',
  'PAUSED',
  'SUCCEEDED',
  'PARTIAL_SUCCESS',
  'FAILED',
] as const;
export const itemStates = ['PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED'] as const;
export type TaskState = (typeof taskStates)[number];
export type TaskType = (typeof taskTypes)[number];
export type ItemState = (typeof itemStates)[number];
export interface BatchTask {
  taskId: string;
  name: string;
  type: TaskType;
  status: TaskState;
  operatorUserId: string;
  createTime: number;
  startTime: number | null;
  finishTime: number | null;
  totalCount: number;
  pendingCount: number;
  runningCount: number;
  successCount: number;
  failedCount: number;
}
export interface TaskItem {
  itemId: string;
  taskId: string;
  status: ItemState;
  target: string;
  resultId?: string;
  errorCode: number | null;
  errorMessage: string | null;
  startTime: number | null;
  finishTime: number | null;
}
export interface TaskQuery {
  page: number;
  size: number;
  taskId?: string;
  status?: TaskState;
  type?: TaskType;
}
export interface ItemQuery {
  page: number;
  size: number;
  taskId: string;
  status?: ItemState;
}
export interface BatchUser {
  username: string;
  identityType: Exclude<IdentityType, typeof IDENTITY.ADMIN>;
  realName?: string;
  email?: string;
  campusNo?: string;
}
export type TaskDraft =
  | { name: string; type: 'USER_REGISTER'; meta: { users: BatchUser[] } }
  | {
      name: string;
      type: 'RESOURCE_FORK';
      meta: {
        sourceResourceId: string;
        sourceVersion?: number;
        targetUserIds: string[];
        targetFolderPath: string[];
        targetResourceName?: string;
        createFolderIfAbsent: boolean;
      };
    };
export interface TaskPage<T> {
  list: T[];
  page: number;
  size: number;
  total: number;
  totalPage: number;
}

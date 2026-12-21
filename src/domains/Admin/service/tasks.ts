import { AdminTaskApi } from '@domain-apis';

import type {
  BatchTask,
  ItemQuery,
  TaskDraft,
  TaskItem,
  TaskPage,
  TaskQuery,
} from '../entity/task';
import { mapTaskItems } from '../mapper/AdminTaskServices.map';

export interface TaskService {
  listTasks(query: TaskQuery): Promise<TaskPage<BatchTask>>;
  getTaskInfo(taskId: string): Promise<BatchTask>;
  listTaskItems(query: ItemQuery): Promise<TaskPage<TaskItem>>;
  createTask(draft: TaskDraft): Promise<string>;
  startTask(taskId: string): Promise<void>;
  stopTask(taskId: string): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
}
export const taskService: TaskService = {
  listTasks: (query) => AdminTaskApi.listTasks(query),
  getTaskInfo: (taskId) => AdminTaskApi.getTaskInfo({ taskId }),
  listTaskItems: async (query) => mapTaskItems(await AdminTaskApi.listTaskItems(query)),
  createTask: (draft) => AdminTaskApi.createTask(draft),
  startTask: async (taskId) => {
    await AdminTaskApi.startTask({ taskId });
  },
  stopTask: async (taskId) => {
    await AdminTaskApi.stopTask({ taskId });
  },
  deleteTask: async (taskId) => {
    await AdminTaskApi.deleteTask({ taskId });
  },
};

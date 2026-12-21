import type { ApiContractRequest, ApiContractResponse } from '@/apis/contract';
import { executeApiContract } from '@/apis/executeApiContract';

import {
  AdminCreateTaskApiContract,
  AdminDeleteTaskApiContract,
  AdminGetTaskInfoApiContract,
  AdminListTaskItemsApiContract,
  AdminListTasksApiContract,
  AdminStartTaskApiContract,
  AdminStopTaskApiContract,
} from './AdminTaskApi.contract';
function listTasks(
  req: ApiContractRequest<typeof AdminListTasksApiContract>
): Promise<ApiContractResponse<typeof AdminListTasksApiContract>> {
  return executeApiContract(AdminListTasksApiContract, req);
}
function getTaskInfo(
  req: ApiContractRequest<typeof AdminGetTaskInfoApiContract>
): Promise<ApiContractResponse<typeof AdminGetTaskInfoApiContract>> {
  return executeApiContract(AdminGetTaskInfoApiContract, req);
}
function listTaskItems(
  req: ApiContractRequest<typeof AdminListTaskItemsApiContract>
): Promise<ApiContractResponse<typeof AdminListTaskItemsApiContract>> {
  return executeApiContract(AdminListTaskItemsApiContract, req);
}
function createTask(
  req: ApiContractRequest<typeof AdminCreateTaskApiContract>
): Promise<ApiContractResponse<typeof AdminCreateTaskApiContract>> {
  return executeApiContract(AdminCreateTaskApiContract, req);
}
function startTask(
  req: ApiContractRequest<typeof AdminStartTaskApiContract>
): Promise<ApiContractResponse<typeof AdminStartTaskApiContract>> {
  return executeApiContract(AdminStartTaskApiContract, req);
}
function stopTask(
  req: ApiContractRequest<typeof AdminStopTaskApiContract>
): Promise<ApiContractResponse<typeof AdminStopTaskApiContract>> {
  return executeApiContract(AdminStopTaskApiContract, req);
}
function deleteTask(
  req: ApiContractRequest<typeof AdminDeleteTaskApiContract>
): Promise<ApiContractResponse<typeof AdminDeleteTaskApiContract>> {
  return executeApiContract(AdminDeleteTaskApiContract, req);
}
export const AdminTaskApi = {
  listTasks,
  getTaskInfo,
  listTaskItems,
  createTask,
  startTask,
  stopTask,
  deleteTask,
};

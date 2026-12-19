import { executeApiContract } from '@/apis/executeApiContract';

import {
  ChangeAdminUserInfoApiContract,
  type ChangeAdminUserInfoApiContractRequest,
  ChangeAdminUserProfileApiContract,
  type ChangeAdminUserProfileApiContractRequest,
  CreateAdminUserApiContract,
  type CreateAdminUserApiContractRequest,
  type CreateAdminUserApiContractResponse,
  FetchAdminUserListApiContract,
  type FetchAdminUserListApiContractRequest,
  type FetchAdminUserListApiContractResponse,
  GetAdminUserInfoApiContract,
  type GetAdminUserInfoApiContractRequest,
  type GetAdminUserInfoApiContractResponse,
  ResetAdminUserPasswordApiContract,
  type ResetAdminUserPasswordApiContractRequest,
} from './AdminUserApi.contract';

/** Admin User API: /admin/user/* */

function createUser(
  req: CreateAdminUserApiContractRequest
): Promise<CreateAdminUserApiContractResponse> {
  return executeApiContract(CreateAdminUserApiContract, req);
}

function getUserList(
  req: FetchAdminUserListApiContractRequest
): Promise<FetchAdminUserListApiContractResponse> {
  return executeApiContract(FetchAdminUserListApiContract, req);
}

function getUserInfo(
  req: GetAdminUserInfoApiContractRequest
): Promise<GetAdminUserInfoApiContractResponse> {
  return executeApiContract(GetAdminUserInfoApiContract, req);
}

async function changeUserInfo(req: ChangeAdminUserInfoApiContractRequest): Promise<void> {
  await executeApiContract(ChangeAdminUserInfoApiContract, req);
}

async function changeUserProfile(req: ChangeAdminUserProfileApiContractRequest): Promise<void> {
  await executeApiContract(ChangeAdminUserProfileApiContract, req);
}

async function resetPassword(req: ResetAdminUserPasswordApiContractRequest): Promise<void> {
  await executeApiContract(ResetAdminUserPasswordApiContract, req);
}

export const AdminUserApi = {
  createUser,
  getUserList,
  getUserInfo,
  changeUserInfo,
  changeUserProfile,
  resetPassword,
};

import { executeApiContract } from '@/apis/executeApiContract';

import {
  GetAdminFeedbackContract,
  type GetAdminFeedbackRequest,
  type GetAdminFeedbackResponse,
  ListAdminFeedbackContract,
  type ListAdminFeedbackRequest,
  type ListAdminFeedbackResponse,
  UpdateAdminFeedbackStatusContract,
  type UpdateAdminFeedbackStatusRequest,
} from './AdminFeedbackApi.contract';

export const AdminFeedbackApi = {
  list(params: ListAdminFeedbackRequest): Promise<ListAdminFeedbackResponse> {
    return executeApiContract(ListAdminFeedbackContract, params);
  },
  get(params: GetAdminFeedbackRequest): Promise<GetAdminFeedbackResponse> {
    return executeApiContract(GetAdminFeedbackContract, params);
  },
  async updateStatus(params: UpdateAdminFeedbackStatusRequest): Promise<void> {
    await executeApiContract(UpdateAdminFeedbackStatusContract, params);
  },
};

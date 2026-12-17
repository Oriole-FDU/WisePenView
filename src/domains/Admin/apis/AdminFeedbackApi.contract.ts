import {
  type ApiContractRequest,
  type ApiContractResponse,
  defineApiContract,
} from '@/apis/contract';
import { EmptyApiResponseSchema } from '@/apis/schema';

import {
  AdminFeedbackApiSchema,
  AdminFeedbackIdRequestSchema,
  ListAdminFeedbackRequestSchema,
  ListAdminFeedbackResponseSchema,
  UpdateAdminFeedbackStatusRequestSchema,
} from './AdminFeedbackApi.schema';

export const ListAdminFeedbackContract = defineApiContract({
  name: 'ListAdminFeedback',
  method: 'GET',
  endpoint: '/admin/system/feedback/listFeedback',
  requestPlacement: 'query',
  transport: 'json',
  request: ListAdminFeedbackRequestSchema,
  response: ListAdminFeedbackResponseSchema,
});
export const GetAdminFeedbackContract = defineApiContract({
  name: 'GetAdminFeedback',
  method: 'GET',
  endpoint: '/admin/system/feedback/{feedbackId}',
  requestPlacement: 'none',
  transport: 'json',
  request: AdminFeedbackIdRequestSchema,
  response: AdminFeedbackApiSchema,
});
export const UpdateAdminFeedbackStatusContract = defineApiContract({
  name: 'UpdateAdminFeedbackStatus',
  method: 'PUT',
  endpoint: '/admin/system/feedback/{feedbackId}/status',
  requestPlacement: 'query',
  transport: 'json',
  request: UpdateAdminFeedbackStatusRequestSchema,
  response: EmptyApiResponseSchema,
});

export type ListAdminFeedbackRequest = ApiContractRequest<typeof ListAdminFeedbackContract>;
export type ListAdminFeedbackResponse = ApiContractResponse<typeof ListAdminFeedbackContract>;
export type GetAdminFeedbackRequest = ApiContractRequest<typeof GetAdminFeedbackContract>;
export type GetAdminFeedbackResponse = ApiContractResponse<typeof GetAdminFeedbackContract>;
export type UpdateAdminFeedbackStatusRequest = ApiContractRequest<
  typeof UpdateAdminFeedbackStatusContract
>;

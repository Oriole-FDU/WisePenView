import {
  type ApiContractRequest,
  type ApiContractResponse,
  defineApiContract,
} from '@/apis/contract';

import {
  GetQuestionnaireForFillingApiRequestSchema,
  GetQuestionnaireSubmissionApiRequestSchema,
  ListMyQuestionnaireSubmissionsApiRequestSchema,
  ListMyQuestionnaireSubmissionsApiResponseSchema,
  QuestionnaireDefinitionApiSchema,
  QuestionnaireSubmissionDetailApiSchema,
  SubmitQuestionnaireApiRequestSchema,
  SubmitQuestionnaireApiResponseSchema,
} from './QuestionnaireApi.schema';

export const GetQuestionnaireForFillingApiContract = defineApiContract({
  name: 'GetQuestionnaireForFillingApi',
  method: 'GET',
  endpoint: '/questionnaire/getQuestionnaireForFilling',
  requestPlacement: 'query',
  transport: 'json',
  request: GetQuestionnaireForFillingApiRequestSchema,
  response: QuestionnaireDefinitionApiSchema,
});

export const SubmitQuestionnaireApiContract = defineApiContract({
  name: 'SubmitQuestionnaireApi',
  method: 'POST',
  endpoint: '/questionnaire/submitQuestionnaire',
  requestPlacement: 'body',
  transport: 'json',
  request: SubmitQuestionnaireApiRequestSchema,
  response: SubmitQuestionnaireApiResponseSchema,
});

export const ListMyQuestionnaireSubmissionsApiContract = defineApiContract({
  name: 'ListMyQuestionnaireSubmissionsApi',
  method: 'GET',
  endpoint: '/questionnaire/listMySubmissions',
  requestPlacement: 'query',
  transport: 'json',
  request: ListMyQuestionnaireSubmissionsApiRequestSchema,
  response: ListMyQuestionnaireSubmissionsApiResponseSchema,
});

export const GetQuestionnaireSubmissionApiContract = defineApiContract({
  name: 'GetQuestionnaireSubmissionApi',
  method: 'GET',
  endpoint: '/questionnaire/getSubmission',
  requestPlacement: 'query',
  transport: 'json',
  request: GetQuestionnaireSubmissionApiRequestSchema,
  response: QuestionnaireSubmissionDetailApiSchema,
});

export type GetQuestionnaireForFillingApiContractRequest = ApiContractRequest<
  typeof GetQuestionnaireForFillingApiContract
>;
export type GetQuestionnaireForFillingApiContractResponse = ApiContractResponse<
  typeof GetQuestionnaireForFillingApiContract
>;
export type SubmitQuestionnaireApiContractRequest = ApiContractRequest<
  typeof SubmitQuestionnaireApiContract
>;
export type SubmitQuestionnaireApiContractResponse = ApiContractResponse<
  typeof SubmitQuestionnaireApiContract
>;
export type ListMyQuestionnaireSubmissionsApiContractRequest = ApiContractRequest<
  typeof ListMyQuestionnaireSubmissionsApiContract
>;
export type ListMyQuestionnaireSubmissionsApiContractResponse = ApiContractResponse<
  typeof ListMyQuestionnaireSubmissionsApiContract
>;
export type GetQuestionnaireSubmissionApiContractRequest = ApiContractRequest<
  typeof GetQuestionnaireSubmissionApiContract
>;
export type GetQuestionnaireSubmissionApiContractResponse = ApiContractResponse<
  typeof GetQuestionnaireSubmissionApiContract
>;

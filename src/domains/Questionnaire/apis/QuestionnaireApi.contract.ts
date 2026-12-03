import {
  type ApiContractRequest,
  type ApiContractResponse,
  defineApiContract,
} from '@/apis/contract';

import {
  GetQuestionnaireForFillingApiRequestSchema,
  QuestionnaireDefinitionApiSchema,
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

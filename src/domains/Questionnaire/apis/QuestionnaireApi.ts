import { executeApiContract } from '@/apis/executeApiContract';

import {
  GetQuestionnaireForFillingApiContract,
  type GetQuestionnaireForFillingApiContractRequest,
  type GetQuestionnaireForFillingApiContractResponse,
  GetQuestionnaireSubmissionApiContract,
  type GetQuestionnaireSubmissionApiContractRequest,
  type GetQuestionnaireSubmissionApiContractResponse,
  ListMyQuestionnaireSubmissionsApiContract,
  type ListMyQuestionnaireSubmissionsApiContractRequest,
  type ListMyQuestionnaireSubmissionsApiContractResponse,
  SubmitQuestionnaireApiContract,
  type SubmitQuestionnaireApiContractRequest,
  type SubmitQuestionnaireApiContractResponse,
} from './QuestionnaireApi.contract';

async function getQuestionnaireForFilling(
  request: GetQuestionnaireForFillingApiContractRequest
): Promise<GetQuestionnaireForFillingApiContractResponse> {
  return executeApiContract(GetQuestionnaireForFillingApiContract, request);
}

async function submitQuestionnaire(
  request: SubmitQuestionnaireApiContractRequest
): Promise<SubmitQuestionnaireApiContractResponse> {
  return executeApiContract(SubmitQuestionnaireApiContract, request);
}

async function listMySubmissions(
  request: ListMyQuestionnaireSubmissionsApiContractRequest
): Promise<ListMyQuestionnaireSubmissionsApiContractResponse> {
  return executeApiContract(ListMyQuestionnaireSubmissionsApiContract, request);
}

async function getSubmission(
  request: GetQuestionnaireSubmissionApiContractRequest
): Promise<GetQuestionnaireSubmissionApiContractResponse> {
  return executeApiContract(GetQuestionnaireSubmissionApiContract, request);
}

export const QuestionnaireApi = {
  getSubmission,
  getQuestionnaireForFilling,
  listMySubmissions,
  submitQuestionnaire,
};

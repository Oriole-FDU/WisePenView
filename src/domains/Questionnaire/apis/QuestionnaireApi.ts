import { executeApiContract } from '@/apis/executeApiContract';

import {
  GetQuestionnaireForFillingApiContract,
  type GetQuestionnaireForFillingApiContractRequest,
  type GetQuestionnaireForFillingApiContractResponse,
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

export const QuestionnaireApi = {
  getQuestionnaireForFilling,
  submitQuestionnaire,
};

import { QuestionnaireApi } from '@domain-apis';

import { QuestionnaireServicesMap } from '../mapper/QuestionnaireServices.map';
import type { IQuestionnaireService } from './index.type';

const getQuestionnaireForFilling = async (resourceId: string) => {
  const data = await QuestionnaireApi.getQuestionnaireForFilling({ resourceId });
  return QuestionnaireServicesMap.mapQuestionnaireDefinitionFromApi(data);
};

// TODO(questionnaire): 临时串联旧接口恢复唯一已提交答卷；后端提供填写状态聚合接口后删除。
const getSubmittedQuestionnaire = async (resourceId: string) => {
  const submissions = await QuestionnaireApi.listMySubmissions({ resourceId });
  const latestSubmission = submissions[0];
  if (!latestSubmission) return undefined;

  const data = await QuestionnaireApi.getSubmission({
    resourceId,
    submissionId: latestSubmission.submissionId,
  });
  return QuestionnaireServicesMap.mapQuestionnaireSubmissionDetailFromApi(data, submissions.length);
};

const submitQuestionnaire: IQuestionnaireService['submitQuestionnaire'] = async ({
  resourceId,
  values,
}) => {
  const data = await QuestionnaireApi.submitQuestionnaire({
    resourceId,
    values: QuestionnaireServicesMap.mapQuestionnaireAnswerValuesToApi(values),
  });
  return QuestionnaireServicesMap.mapQuestionnaireSubmitResponseFromApi(data);
};

export const createQuestionnaireServices = (): IQuestionnaireService => ({
  getSubmittedQuestionnaire,
  getQuestionnaireForFilling,
  submitQuestionnaire,
});

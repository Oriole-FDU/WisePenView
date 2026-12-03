import { QuestionnaireApi } from '@domain-apis';

import { QuestionnaireServicesMap } from '../mapper/QuestionnaireServices.map';
import type { IQuestionnaireService } from './index.type';

const getQuestionnaireForFilling = async (resourceId: string) => {
  const data = await QuestionnaireApi.getQuestionnaireForFilling({ resourceId });
  return QuestionnaireServicesMap.mapQuestionnaireDefinitionFromApi(data);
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
  getQuestionnaireForFilling,
  submitQuestionnaire,
});

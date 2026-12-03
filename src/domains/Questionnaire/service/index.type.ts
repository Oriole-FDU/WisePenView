import type {
  QuestionnaireDefinition,
  QuestionnaireSubmitResult,
  SubmitQuestionnaireParams,
} from '../entity/questionnaire';

export interface IQuestionnaireService {
  getQuestionnaireForFilling(resourceId: string): Promise<QuestionnaireDefinition>;
  submitQuestionnaire(params: SubmitQuestionnaireParams): Promise<QuestionnaireSubmitResult>;
}

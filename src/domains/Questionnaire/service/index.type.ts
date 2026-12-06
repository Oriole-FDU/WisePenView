import type {
  QuestionnaireDefinition,
  QuestionnaireSubmissionDetail,
  QuestionnaireSubmitResult,
  SubmitQuestionnaireParams,
} from '../entity/questionnaire';

export interface IQuestionnaireService {
  getQuestionnaireForFilling(resourceId: string): Promise<QuestionnaireDefinition>;
  getSubmittedQuestionnaire(resourceId: string): Promise<QuestionnaireSubmissionDetail | undefined>;
  submitQuestionnaire(params: SubmitQuestionnaireParams): Promise<QuestionnaireSubmitResult>;
}

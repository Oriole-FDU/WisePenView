import type { QuestionnaireAnswerReview } from '../../_common/questionnaireReview';

export interface QuestionnaireResultProps {
  idPrefix: string;
  resourceName: string;
  review: QuestionnaireAnswerReview;
  showTitle?: boolean;
  titleId: string;
}

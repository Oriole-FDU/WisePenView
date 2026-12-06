import type { QuestionnaireAnswerReview } from '../../_common/questionnaireReview';

export interface QuestionnaireResultProps {
  idPrefix: string;
  resourceName: string;
  review: QuestionnaireAnswerReview;
  canRedo: boolean;
  onRedo: () => void;
  showTitle?: boolean;
  titleId: string;
}

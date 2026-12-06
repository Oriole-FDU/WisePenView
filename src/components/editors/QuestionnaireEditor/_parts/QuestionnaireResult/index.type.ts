import type { QuestionnaireAnswerReview } from '../../_common/questionnaireReview';

export interface QuestionnaireResultProps {
  resourceName: string;
  review: QuestionnaireAnswerReview;
  canRedo: boolean;
  onRedo: () => void;
}

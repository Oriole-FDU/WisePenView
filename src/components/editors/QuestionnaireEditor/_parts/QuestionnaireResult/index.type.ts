import type { QuestionnaireType } from '@/domains/Questionnaire';

import type { QuestionnaireAnswerReview } from '../../_common/questionnaireReview';

export interface QuestionnaireResultProps {
  completionMessage: string;
  questionnaireType: QuestionnaireType;
  review: QuestionnaireAnswerReview;
}

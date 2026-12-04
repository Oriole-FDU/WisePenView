import type {
  QuestionnaireDefinition,
  QuestionnaireSubmissionDetail,
} from '@/domains/Questionnaire';

import type { QuestionnaireRenderPage } from '../../_common/questionnaireModel';

export interface QuestionnaireFormProps {
  definition: QuestionnaireDefinition;
  pages: QuestionnaireRenderPage[];
  resourceName: string;
  restoredSubmission?: QuestionnaireSubmissionDetail;
}

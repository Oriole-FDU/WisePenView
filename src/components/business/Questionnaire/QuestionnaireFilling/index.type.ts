import type { ReactNode } from 'react';

import type {
  QuestionnaireDefinition,
  QuestionnaireSubmissionDetail,
} from '@/domains/Questionnaire';

export interface QuestionnaireFillingState {
  completed: boolean;
  dirty: boolean;
  submitting: boolean;
}

export interface QuestionnaireFillingProps {
  definition: QuestionnaireDefinition;
  onRetry?: () => void;
  renderFrame?: (state: QuestionnaireFillingState, content: ReactNode) => ReactNode;
  resourceId: string;
  resourceName: string;
  restoredSubmission?: QuestionnaireSubmissionDetail;
  showTitle?: boolean;
}

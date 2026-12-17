import type { QuestionnaireColumn } from '@/domains/Questionnaire';

import type { QuestionnaireFormValue } from '../../_common/questionnaireModel';

export interface QuestionnaireQuestionProps {
  column: QuestionnaireColumn;
  idPrefix: string;
  questionNumber: number;
  value: QuestionnaireFormValue;
  errorMessage?: string;
  onChange(value: QuestionnaireFormValue): void;
  onBlur(): void;
}

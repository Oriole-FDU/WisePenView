import type {
  QuestionnaireFormValue,
  QuestionnaireFormValues,
  QuestionnaireRenderPage,
} from '../../_common/questionnaireModel';

export interface QuestionnairePageProps {
  idPrefix: string;
  page: QuestionnaireRenderPage;
  titleId: string;
  values: QuestionnaireFormValues;
  errors: Partial<Record<string, string>>;
  onChange(columnId: string, value: QuestionnaireFormValue): void;
  onBlur(columnId: string): void;
}

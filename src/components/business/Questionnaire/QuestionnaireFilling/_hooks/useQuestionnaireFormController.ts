import type { FormEvent } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useQuestionnaireService } from '@/domains';
import type {
  QuestionnaireDefinition,
  QuestionnaireSubmissionDetail,
} from '@/domains/Questionnaire';
import { useApi } from '@/hooks/useApi';
import { useFormValidation } from '@/hooks/useFormValidation';
import { parseErrorMessage } from '@/utils/error';

import {
  areQuestionnaireValuesEqual,
  buildInitialQuestionnaireValues,
  buildQuestionnaireAnswerValues,
  formatQuestionnaireValidationIssue,
  getFirstInvalidQuestionnairePage,
  getQuestionColumnFieldId,
  getQuestionnairePageTitleId,
  getQuestionnaireTitleId,
  isQuestionnaireValueEmpty,
  type QuestionnaireFormValue,
  type QuestionnaireFormValues,
  type QuestionnaireRenderPage,
  validateQuestionnaireAnswer,
} from '../_common/questionnaireModel';

interface UseQuestionnaireFormControllerParams {
  definition: QuestionnaireDefinition;
  idPrefix: string;
  pages: QuestionnaireRenderPage[];
  resourceId: string;
  restoredSubmission?: QuestionnaireSubmissionDetail;
}

export function useQuestionnaireFormController({
  definition,
  idPrefix,
  pages,
  resourceId,
  restoredSubmission,
}: UseQuestionnaireFormControllerParams) {
  const { t } = useTranslation('questionnaire');
  const questionnaireService = useQuestionnaireService();
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [completed, setCompleted] = useState(Boolean(restoredSubmission));
  const columns = pages.flatMap((page) => page.questions.map(({ column }) => column));
  const columnById = new Map(columns.map((column) => [column.columnId, column] as const));
  const fields = columns.map((column) => column.columnId);
  const initialValues = restoredSubmission
    ? Object.fromEntries(
        Object.entries(restoredSubmission.values).map(([columnId, value]) => [
          columnId,
          Array.isArray(value) ? [...value] : value,
        ])
      )
    : buildInitialQuestionnaireValues(definition);

  const validation = useFormValidation<QuestionnaireFormValues, string>({
    initialValues: () => initialValues,
    fields,
    validateField: (field, values) => {
      const column = columnById.get(field);
      if (!column) return undefined;
      const issue = validateQuestionnaireAnswer(column, values[field]);
      return issue ? formatQuestionnaireValidationIssue(issue, t) : undefined;
    },
    isFieldEmpty: (field, values) => isQuestionnaireValueEmpty(values[field]),
  });

  const {
    data: submittedResult,
    loading: submitting,
    error: submitError,
    run: submitQuestionnaire,
  } = useApi(
    () =>
      questionnaireService.submitQuestionnaire({
        resourceId,
        values: buildQuestionnaireAnswerValues(columns, validation.values),
      }),
    {
      manual: true,
      onSuccess: () => {
        setCompleted(true);
        window.setTimeout(() => {
          document.getElementById(getQuestionnaireTitleId(idPrefix))?.focus();
        }, 0);
      },
    }
  );

  const dirty = !completed && !areQuestionnaireValuesEqual(validation.values, initialValues);
  const submissionResult = submittedResult ?? restoredSubmission?.result;
  const currentPage = pages[currentPageIndex];
  const isLastPage = currentPageIndex === pages.length - 1;

  const focusField = (columnId: string) => {
    window.setTimeout(() => {
      document.getElementById(getQuestionColumnFieldId(columnId, idPrefix))?.focus();
    }, 0);
  };

  const focusPage = (pageIndex: number) => {
    const pageId = pages[pageIndex]?.id;
    if (!pageId) return;
    window.setTimeout(() => {
      document.getElementById(getQuestionnairePageTitleId(pageId, idPrefix))?.focus();
    }, 0);
  };

  const handleChange = (columnId: string, value: QuestionnaireFormValue) => {
    validation.changeField(columnId, value);
  };

  const handleBlur = (columnId: string) => {
    validation.blurField(columnId);
  };

  const handleNext = () => {
    const pageColumns = currentPage?.questions.map(({ column }) => column) ?? [];
    const pageFields = pageColumns.map((column) => column.columnId);
    if (!validation.validateFields(pageFields)) {
      const firstInvalid = pageColumns.find((column) =>
        validateQuestionnaireAnswer(column, validation.values[column.columnId])
      );
      if (firstInvalid) focusField(firstInvalid.columnId);
      return;
    }
    const nextPageIndex = Math.min(currentPageIndex + 1, pages.length - 1);
    setCurrentPageIndex(nextPageIndex);
    focusPage(nextPageIndex);
  };

  const handlePrevious = () => {
    const previousPageIndex = Math.max(currentPageIndex - 1, 0);
    setCurrentPageIndex(previousPageIndex);
    focusPage(previousPageIndex);
  };

  const handleSubmit = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (submitting || completed) return;
    if (!isLastPage) {
      handleNext();
      return;
    }
    const valid = validation.validateForm();
    if (!valid) {
      const firstInvalid = getFirstInvalidQuestionnairePage(pages, validation.values);
      if (firstInvalid) {
        setCurrentPageIndex(firstInvalid.pageIndex);
        focusField(firstInvalid.columnId);
      }
      return;
    }
    submitQuestionnaire();
  };

  return {
    completed,
    currentPage,
    currentPageIndex,
    dirty,
    pageCount: pages.length,
    isLastPage,
    values: validation.values,
    errors: validation.errors,
    submitting,
    submitError: submitError ? parseErrorMessage(submitError) : undefined,
    submissionResult,
    handleChange,
    handleBlur,
    handleNext,
    handlePrevious,
    handleSubmit,
  };
}

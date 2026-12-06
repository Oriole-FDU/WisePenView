import type { FormEvent } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useEditorSurface } from '@/components/editors/_context';
import { waitForEditor } from '@/components/editors/_runtime/editorRuntime';
import { useEditorRuntime } from '@/components/editors/_runtime/useEditorRuntime';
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
  isQuestionnaireValueEmpty,
  type QuestionnaireFormValue,
  type QuestionnaireFormValues,
  type QuestionnaireRenderPage,
  validateQuestionnaireAnswer,
} from '../_common/questionnaireModel';

interface UseQuestionnaireFormControllerParams {
  definition: QuestionnaireDefinition;
  pages: QuestionnaireRenderPage[];
  resourceName: string;
  restoredSubmission?: QuestionnaireSubmissionDetail;
}

export function useQuestionnaireFormController({
  definition,
  pages,
  resourceName,
  restoredSubmission,
}: UseQuestionnaireFormControllerParams) {
  const { t } = useTranslation('questionnaire');
  const { target } = useEditorSurface();
  const questionnaireService = useQuestionnaireService();
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [completed, setCompleted] = useState(Boolean(restoredSubmission));
  const [submissionCount, setSubmissionCount] = useState(restoredSubmission?.submissionCount ?? 0);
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
  const [baselineValues, setBaselineValues] = useState(initialValues);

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
        resourceId: target.resourceId,
        values: buildQuestionnaireAnswerValues(columns, validation.values),
      }),
    {
      manual: true,
      onSuccess: () => {
        setCompleted(true);
        setSubmissionCount((count) => count + 1);
        window.setTimeout(() => {
          document.getElementById('questionnaire-title')?.focus();
        }, 0);
      },
    }
  );

  const dirty = !completed && !areQuestionnaireValuesEqual(validation.values, baselineValues);
  const submissionResult = submittedResult ?? restoredSubmission?.result;
  const currentPage = pages[currentPageIndex];
  const isLastPage = currentPageIndex === pages.length - 1;
  const maxSubmissions = definition.submissionPolicy?.maxSubmissionsPerUser;
  const canRedo = completed && (maxSubmissions == null || submissionCount < maxSubmissions);

  useEditorRuntime(
    {
      openedResource: {
        ...target,
        resourceName,
      },
      loading: false,
      readOnly: false,
      hasUnsavedChanges: dirty,
      pendingWork: submitting,
      warnBeforeUnload: dirty,
    },
    async (context, editor) => {
      if (!(await waitForEditor(editor, (snapshot) => !snapshot.pendingWork, context.signal))) {
        return false;
      }
      if (!editor.getSnapshot().hasUnsavedChanges || context.signal.aborted) return true;
      const choice = await context.confirm({
        title: t('leave.title'),
        description: t('leave.description'),
        confirmText: t('leave.discard'),
        warning: true,
      });
      return choice !== 'cancel' && !context.signal.aborted;
    }
  );

  const focusField = (columnId: string) => {
    window.setTimeout(() => {
      document.getElementById(getQuestionColumnFieldId(columnId))?.focus();
    }, 0);
  };

  const focusPage = (pageIndex: number) => {
    const pageId = pages[pageIndex]?.id;
    if (!pageId) return;
    window.setTimeout(() => {
      document.getElementById(getQuestionnairePageTitleId(pageId))?.focus();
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

  const handleRedo = () => {
    if (!canRedo) return;
    const nextValues = buildInitialQuestionnaireValues(definition);
    setBaselineValues(nextValues);
    validation.reset(() => nextValues);
    setCurrentPageIndex(0);
    setCompleted(false);
    focusPage(0);
  };

  return {
    canRedo,
    completed,
    currentPage,
    currentPageIndex,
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
    handleRedo,
    handleSubmit,
  };
}

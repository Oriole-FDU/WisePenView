import type {
  QuestionnaireBooleanColumn,
  QuestionnaireChoiceColumn,
  QuestionnaireColumn,
  QuestionnaireSubmitResult,
} from '@/domains/Questionnaire';

import type {
  QuestionnaireFormValue,
  QuestionnaireFormValues,
  QuestionnaireRenderPage,
} from './questionnaireModel';

export interface QuestionnaireAnswerReviewQuestion {
  column: QuestionnaireColumn;
  questionNumber: number;
  userAnswer?: QuestionnaireFormValue;
  userAnswerIds: string[];
  correctAnswerIds: string[];
  isCorrect?: boolean;
  explanation?: string;
}

export interface QuestionnaireAnswerReview {
  questions: QuestionnaireAnswerReviewQuestion[];
  correctCount: number;
  gradedQuestionCount: number;
  ungradedQuestionCount: number;
}

function isReviewableColumn(
  column: QuestionnaireColumn
): column is QuestionnaireChoiceColumn | QuestionnaireBooleanColumn {
  return column.type === 'CHOICE' || column.type === 'BOOLEAN';
}

function getChoiceAnswerIds(column: QuestionnaireChoiceColumn, value: unknown): string[] {
  const rawIds = column.multiple
    ? Array.isArray(value)
      ? value
      : []
    : typeof value === 'string'
      ? [value]
      : [];
  const selectedIds = new Set(rawIds.filter((item): item is string => typeof item === 'string'));
  return column.options
    .filter((option) => selectedIds.has(option.optionId))
    .map((option) => option.optionId);
}

function buildUngradedReviewQuestion(
  column: QuestionnaireColumn,
  questionNumber: number,
  value: QuestionnaireFormValue
): QuestionnaireAnswerReviewQuestion {
  const userAnswerIds = isReviewableColumn(column)
    ? column.type === 'CHOICE'
      ? getChoiceAnswerIds(column, value)
      : typeof value === 'boolean'
        ? [String(value)]
        : []
    : [];
  return {
    column,
    questionNumber,
    userAnswer: value,
    userAnswerIds,
    correctAnswerIds: [],
  };
}

function areUnorderedAnswersEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false;
  const rightIds = new Set(right);
  return left.every((id) => rightIds.has(id));
}

function buildChoiceReviewQuestion(
  column: QuestionnaireChoiceColumn,
  questionNumber: number,
  value: QuestionnaireFormValue,
  correctValue: unknown,
  explanation?: string
): QuestionnaireAnswerReviewQuestion {
  const correctAnswerIds = getChoiceAnswerIds(column, correctValue);
  const userAnswerIds = getChoiceAnswerIds(column, value);
  return {
    column,
    questionNumber,
    userAnswer: value,
    userAnswerIds,
    correctAnswerIds,
    isCorrect:
      correctAnswerIds.length > 0
        ? areUnorderedAnswersEqual(userAnswerIds, correctAnswerIds)
        : undefined,
    explanation,
  };
}

function buildBooleanReviewQuestion(
  column: QuestionnaireBooleanColumn,
  questionNumber: number,
  value: QuestionnaireFormValue,
  correctValue: unknown,
  explanation?: string
): QuestionnaireAnswerReviewQuestion {
  const userAnswerIds = typeof value === 'boolean' ? [String(value)] : [];
  const correctAnswerIds = typeof correctValue === 'boolean' ? [String(correctValue)] : [];
  return {
    column,
    questionNumber,
    userAnswer: value,
    userAnswerIds,
    correctAnswerIds,
    isCorrect:
      correctAnswerIds.length === 1
        ? userAnswerIds.length === 1 && userAnswerIds[0] === correctAnswerIds[0]
        : undefined,
    explanation,
  };
}

export function buildQuestionnaireAnswerReview(
  pages: QuestionnaireRenderPage[],
  values: QuestionnaireFormValues,
  submission: QuestionnaireSubmitResult
): QuestionnaireAnswerReview {
  const questions = pages.flatMap((page) =>
    page.questions.map(({ column, questionNumber }): QuestionnaireAnswerReviewQuestion => {
      const value = values[column.columnId];
      if (!isReviewableColumn(column) || submission.type !== 'EXAM')
        return buildUngradedReviewQuestion(column, questionNumber, value);

      const detail = submission.answerDetails[column.columnId];
      if (!detail) return buildUngradedReviewQuestion(column, questionNumber, value);

      const explanation = detail.answerExplanation?.trim() || undefined;
      return column.type === 'CHOICE'
        ? buildChoiceReviewQuestion(column, questionNumber, value, detail.defaultValue, explanation)
        : buildBooleanReviewQuestion(
            column,
            questionNumber,
            value,
            detail.defaultValue,
            explanation
          );
    })
  );
  const gradedQuestions = questions.filter((question) => question.isCorrect !== undefined);

  return {
    questions,
    correctCount: gradedQuestions.filter((question) => question.isCorrect).length,
    gradedQuestionCount: gradedQuestions.length,
    ungradedQuestionCount: questions.length - gradedQuestions.length,
  };
}

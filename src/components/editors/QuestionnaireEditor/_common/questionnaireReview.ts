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
  QuestionnaireRenderQuestion,
} from './questionnaireModel';

export type QuestionnaireReviewColumn = QuestionnaireChoiceColumn | QuestionnaireBooleanColumn;

export interface QuestionnaireAnswerReviewQuestion {
  column: QuestionnaireReviewColumn;
  questionNumber: number;
  userAnswerIds: string[];
  correctAnswerIds: string[];
  isCorrect: boolean;
  explanation?: string;
}

export interface QuestionnaireAnswerReview {
  questions: QuestionnaireAnswerReviewQuestion[];
  correctCount: number;
  supportedQuestionCount: number;
  ungradedQuestionCount: number;
}

function isReviewableColumn(column: QuestionnaireColumn): column is QuestionnaireReviewColumn {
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
): QuestionnaireAnswerReviewQuestion | undefined {
  const correctAnswerIds = getChoiceAnswerIds(column, correctValue);
  if (correctAnswerIds.length === 0) return undefined;

  const userAnswerIds = getChoiceAnswerIds(column, value);
  return {
    column,
    questionNumber,
    userAnswerIds,
    correctAnswerIds,
    isCorrect: areUnorderedAnswersEqual(userAnswerIds, correctAnswerIds),
    explanation,
  };
}

function buildBooleanReviewQuestion(
  column: QuestionnaireBooleanColumn,
  questionNumber: number,
  value: QuestionnaireFormValue,
  correctValue: unknown,
  explanation?: string
): QuestionnaireAnswerReviewQuestion | undefined {
  if (typeof correctValue !== 'boolean') return undefined;

  const userAnswerIds = typeof value === 'boolean' ? [String(value)] : [];
  const correctAnswerIds = [String(correctValue)];
  return {
    column,
    questionNumber,
    userAnswerIds,
    correctAnswerIds,
    isCorrect: userAnswerIds.length === 1 && userAnswerIds[0] === correctAnswerIds[0],
    explanation,
  };
}

export function buildQuestionnaireAnswerReview(
  pages: QuestionnaireRenderPage[],
  values: QuestionnaireFormValues,
  submission: QuestionnaireSubmitResult
): QuestionnaireAnswerReview {
  const supportedQuestions = pages
    .flatMap((page) => page.questions)
    .filter(
      (question): question is QuestionnaireRenderQuestion & { column: QuestionnaireReviewColumn } =>
        isReviewableColumn(question.column)
    );
  if (submission.type !== 'EXAM') {
    return {
      questions: [],
      correctCount: 0,
      supportedQuestionCount: supportedQuestions.length,
      ungradedQuestionCount: supportedQuestions.length,
    };
  }

  const questions = supportedQuestions.flatMap(({ column, questionNumber }) => {
    const detail = submission.answerDetails[column.columnId];
    if (!detail) return [];

    const explanation = detail.answerExplanation?.trim() || undefined;
    const reviewQuestion =
      column.type === 'CHOICE'
        ? buildChoiceReviewQuestion(
            column,
            questionNumber,
            values[column.columnId],
            detail.defaultValue,
            explanation
          )
        : buildBooleanReviewQuestion(
            column,
            questionNumber,
            values[column.columnId],
            detail.defaultValue,
            explanation
          );
    return reviewQuestion ? [reviewQuestion] : [];
  });

  return {
    questions,
    correctCount: questions.filter((question) => question.isCorrect).length,
    supportedQuestionCount: supportedQuestions.length,
    ungradedQuestionCount: supportedQuestions.length - questions.length,
  };
}

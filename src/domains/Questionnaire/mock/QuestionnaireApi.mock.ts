import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

import type {
  GetQuestionnaireSubmissionApiRequest,
  ListMyQuestionnaireSubmissionsApiRequest,
  QuestionnaireAnswerApi,
  QuestionnaireSubmissionDetailApi,
  SubmitQuestionnaireApiRequest,
} from '../apis/QuestionnaireApi.schema';
import { QuestionnairesMockDefinition, QuestionnairesMockSubmittedValues } from './mockdata';

interface MockSubmission {
  resourceId: string;
  submissionId: string;
  values: Record<string, QuestionnaireAnswerApi>;
}

const MOCK_SUBMISSION_STORAGE_PREFIX = 'questionnaire-mock-submission:';
const MOCKED_SUBMITTED_RESOURCE_ID = 'mock-questionnaire-submitted';
const SUBMISSION_LIMIT_ERROR_CODE = 10625;

function getStorageKey(resourceId: string): string {
  return `${MOCK_SUBMISSION_STORAGE_PREFIX}${resourceId}`;
}

function getSubmissionId(resourceId: string): string {
  return `${resourceId}-submission`;
}

const SEEDED_MOCK_SUBMISSIONS: Record<string, MockSubmission> = {
  [MOCKED_SUBMITTED_RESOURCE_ID]: {
    resourceId: MOCKED_SUBMITTED_RESOURCE_ID,
    submissionId: getSubmissionId(MOCKED_SUBMITTED_RESOURCE_ID),
    values: QuestionnairesMockSubmittedValues,
  },
};

function readMockSubmission(resourceId: string): MockSubmission | undefined {
  const raw = window.sessionStorage.getItem(getStorageKey(resourceId));
  if (!raw) return SEEDED_MOCK_SUBMISSIONS[resourceId];
  try {
    return JSON.parse(raw) as MockSubmission;
  } catch {
    window.sessionStorage.removeItem(getStorageKey(resourceId));
    return SEEDED_MOCK_SUBMISSIONS[resourceId];
  }
}

function writeMockSubmission(submission: MockSubmission): void {
  window.sessionStorage.setItem(getStorageKey(submission.resourceId), JSON.stringify(submission));
}

function buildMockAnswerDetails() {
  return Object.fromEntries(
    QuestionnairesMockDefinition.columns.flatMap((column) => {
      if ((column.type !== 'CHOICE' && column.type !== 'BOOLEAN') || column.defaultValue == null) {
        return [];
      }
      return [
        [
          column.columnId,
          {
            columnId: column.columnId,
            defaultValue: column.defaultValue,
            answerExplanation: column.answerExplanation,
          },
        ],
      ];
    })
  );
}

function buildDefinitionForSubmission(showAnswers: boolean) {
  return showAnswers
    ? QuestionnairesMockDefinition
    : {
        ...QuestionnairesMockDefinition,
        columns: QuestionnairesMockDefinition.columns.map((column) => ({
          ...column,
          defaultValue: null,
          answerExplanation: null,
        })),
      };
}

async function getQuestionnaireForFilling({ resourceId }: { resourceId: string }) {
  if (readMockSubmission(resourceId)) {
    throw createError({
      code: SUBMISSION_LIMIT_ERROR_CODE,
      source: 'api',
      serverMsg: '已达到提交次数上限',
    });
  }
  const definition = QuestionnairesMockDefinition;
  return {
    ...definition,
    description: `问卷 ${resourceId}`,
    columns:
      definition.questionnaireType === 'EXAM'
        ? definition.columns.map((column) => ({
            ...column,
            defaultValue: null,
            answerExplanation: null,
          }))
        : definition.columns,
  };
}

async function submitQuestionnaire({ resourceId, values }: SubmitQuestionnaireApiRequest) {
  if (readMockSubmission(resourceId)) {
    throw createError({
      code: SUBMISSION_LIMIT_ERROR_CODE,
      source: 'api',
      serverMsg: '已达到提交次数上限',
    });
  }
  const submissionId = getSubmissionId(resourceId);
  writeMockSubmission({
    resourceId,
    submissionId,
    values,
  });
  const showAnswers =
    QuestionnairesMockDefinition.questionnaireType === 'EXAM' &&
    QuestionnairesMockDefinition.submissionPolicy?.showAnswersAfterSubmit === true;
  return {
    submissionId,
    type: 'EXAM' as const,
    answerDetails: showAnswers ? buildMockAnswerDetails() : {},
  };
}

async function listMySubmissions({ resourceId }: ListMyQuestionnaireSubmissionsApiRequest) {
  const submission = readMockSubmission(resourceId);
  return submission ? [{ submissionId: submission.submissionId }] : [];
}

async function getSubmission({
  resourceId,
  submissionId,
}: GetQuestionnaireSubmissionApiRequest): Promise<QuestionnaireSubmissionDetailApi> {
  const submission = readMockSubmission(resourceId);
  if (!submission || submission.submissionId !== submissionId) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.VALIDATION,
      source: 'client',
      serverMsg: 'Mock questionnaire submission not found',
    });
  }
  const showAnswers =
    QuestionnairesMockDefinition.questionnaireType !== 'EXAM' ||
    QuestionnairesMockDefinition.submissionPolicy?.showAnswersAfterSubmit === true;
  return {
    ...buildDefinitionForSubmission(showAnswers),
    description: `问卷 ${resourceId}`,
    submissionId,
    values: submission.values,
  };
}

export const QuestionnaireApi = {
  getSubmission,
  getQuestionnaireForFilling,
  listMySubmissions,
  submitQuestionnaire,
};

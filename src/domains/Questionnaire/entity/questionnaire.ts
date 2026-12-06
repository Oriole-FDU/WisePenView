import type { EnumValue } from '@/utils/type/enum';
import { defineEnum } from '@/utils/type/enum';

export const QUESTIONNAIRE_COLUMN_TYPE = defineEnum([
  'TEXT',
  'CHOICE',
  'NUMBER',
  'DATETIME',
  'BOOLEAN',
  'RESOURCE',
] as const);

export const QUESTIONNAIRE_TYPE = defineEnum(['QUESTIONNAIRE', 'EXAM'] as const);

export type QuestionnaireColumnType = EnumValue<typeof QUESTIONNAIRE_COLUMN_TYPE>;
export type QuestionnaireType = EnumValue<typeof QUESTIONNAIRE_TYPE>;
export type QuestionnaireAnswerValue = string | string[] | boolean;
export type QuestionnaireAnswerValues = Record<string, QuestionnaireAnswerValue>;

interface QuestionnaireColumnBase {
  columnId: string;
  name?: string;
  description?: string;
  answerExplanation?: string;
  required: boolean;
  defaultValue?: unknown;
}

export interface QuestionnaireTextColumn extends QuestionnaireColumnBase {
  type: 'TEXT';
  minLength?: number;
  maxLength?: number;
}

export interface QuestionnaireChoiceOption {
  optionId: string;
  isImage: boolean;
  content: string;
  other: boolean;
}

export interface QuestionnaireChoiceColumn extends QuestionnaireColumnBase {
  type: 'CHOICE';
  options: QuestionnaireChoiceOption[];
  multiple: boolean;
  minSelections?: number;
  maxSelections?: number;
}

export interface QuestionnaireNumberColumn extends QuestionnaireColumnBase {
  type: 'NUMBER';
  min?: string;
  max?: string;
  scale?: number;
}

export interface QuestionnaireDateTimeColumn extends QuestionnaireColumnBase {
  type: 'DATETIME';
  min?: number;
  max?: number;
}

export interface QuestionnaireBooleanColumn extends QuestionnaireColumnBase {
  type: 'BOOLEAN';
  trueLabel?: string;
  falseLabel?: string;
}

export interface QuestionnaireResourceColumn extends QuestionnaireColumnBase {
  type: 'RESOURCE';
  allowedResourceTypes?: string[];
  maxResources?: number;
}

export type QuestionnaireColumn =
  | QuestionnaireTextColumn
  | QuestionnaireChoiceColumn
  | QuestionnaireNumberColumn
  | QuestionnaireDateTimeColumn
  | QuestionnaireBooleanColumn
  | QuestionnaireResourceColumn;

export interface QuestionnairePageItem {
  index?: number;
  columnId: string;
  hidden: boolean;
}

export interface QuestionnairePage {
  index?: number;
  title?: string;
  description?: string;
  restartQuestionNumbering: boolean;
  items: QuestionnairePageItem[];
}

export interface QuestionnaireSubmissionPolicy {
  anonymous: boolean;
  maxSubmissionsPerUser?: number;
  draftAllowed: boolean;
  editableAfterSubmit: boolean;
  showAnswersAfterSubmit: boolean;
  startTime?: number;
  endTime?: number;
}

export interface QuestionnaireDefinition {
  questionnaireType: QuestionnaireType;
  description?: string;
  columns: QuestionnaireColumn[];
  pages: QuestionnairePage[];
  completionMessage?: string;
  submissionPolicy?: QuestionnaireSubmissionPolicy;
}

export interface SubmitQuestionnaireParams {
  resourceId: string;
  values: QuestionnaireAnswerValues;
}

export interface QuestionnaireSubmitAnswerDetail {
  columnId: string;
  defaultValue?: unknown;
  answerExplanation?: string;
}

export interface QuestionnaireSubmitResult {
  submissionId: string;
  type: QuestionnaireType;
  answerDetails: Record<string, QuestionnaireSubmitAnswerDetail>;
}

export interface QuestionnaireSubmissionDetail {
  definition: QuestionnaireDefinition;
  submissionId: string;
  submissionCount: number;
  values: QuestionnaireAnswerValues;
  result: QuestionnaireSubmitResult;
}

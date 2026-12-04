import { z } from 'zod';

import { NonEmptyStringSchema } from '@/apis/schema/string';
import { EpochMillisSchema } from '@/apis/schema/time';

const OptionalNullableBooleanSchema = z.boolean().nullable().optional();
const OptionalNullableStringSchema = z.string().nullable().optional();
const OptionalEpochMillisSchema = EpochMillisSchema.nullable().optional();
const DecimalApiSchema = z.union([z.number(), z.string()]);

export const QuestionnaireTypeApiSchema = z.enum(['QUESTIONNAIRE', 'EXAM']);

const QuestionnaireColumnBaseApiSchema = z.object({
  columnId: NonEmptyStringSchema,
  name: OptionalNullableStringSchema,
  description: OptionalNullableStringSchema,
  answerExplanation: OptionalNullableStringSchema,
  required: OptionalNullableBooleanSchema,
  defaultValue: z.unknown().nullable().optional(),
});

export const TextColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('TEXT'),
  minLength: z.number().int().nonnegative().nullable().optional(),
  maxLength: z.number().int().nonnegative().nullable().optional(),
});

export const ChoiceOptionApiSchema = z.object({
  optionId: NonEmptyStringSchema,
  isImage: OptionalNullableBooleanSchema,
  content: z.string().nullable().optional(),
  other: OptionalNullableBooleanSchema,
});

export const ChoiceColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('CHOICE'),
  options: z.array(ChoiceOptionApiSchema),
  multiple: OptionalNullableBooleanSchema,
  minSelections: z.number().int().positive().nullable().optional(),
  maxSelections: z.number().int().positive().nullable().optional(),
}).refine(
  (column) => {
    const optionCount = column.options.length;
    const minMaxSelections = column.multiple === true ? 2 : 1;
    return (
      (column.minSelections == null || column.minSelections <= optionCount) &&
      (column.maxSelections == null ||
        (column.maxSelections >= minMaxSelections && column.maxSelections <= optionCount)) &&
      (column.minSelections == null ||
        column.maxSelections == null ||
        column.minSelections <= column.maxSelections)
    );
  },
  { message: '选择题数量限制非法' }
);

export const NumberColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('NUMBER'),
  min: DecimalApiSchema.nullable().optional(),
  max: DecimalApiSchema.nullable().optional(),
  scale: z.number().int().nonnegative().nullable().optional(),
});

export const DateTimeColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('DATETIME'),
  min: OptionalEpochMillisSchema,
  max: OptionalEpochMillisSchema,
});

export const BooleanColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('BOOLEAN'),
  trueLabel: OptionalNullableStringSchema,
  falseLabel: OptionalNullableStringSchema,
});

export const ResourceColumnApiSchema = QuestionnaireColumnBaseApiSchema.extend({
  type: z.literal('RESOURCE'),
  allowedResourceTypes: z.array(NonEmptyStringSchema).nullable().optional(),
  maxResources: z.number().int().positive().nullable().optional(),
});

export const QuestionnaireColumnApiSchema = z.discriminatedUnion('type', [
  TextColumnApiSchema,
  ChoiceColumnApiSchema,
  NumberColumnApiSchema,
  DateTimeColumnApiSchema,
  BooleanColumnApiSchema,
  ResourceColumnApiSchema,
]);

export const QuestionnairePageItemApiSchema = z.object({
  index: z.number().int().positive().nullable().optional(),
  columnId: NonEmptyStringSchema,
  hidden: OptionalNullableBooleanSchema,
});

export const QuestionnairePageApiSchema = z.object({
  index: z.number().int().positive().nullable().optional(),
  title: OptionalNullableStringSchema,
  description: OptionalNullableStringSchema,
  restartQuestionNumbering: OptionalNullableBooleanSchema,
  items: z.array(QuestionnairePageItemApiSchema),
});

export const QuestionnaireSubmissionPolicyApiSchema = z.object({
  anonymous: OptionalNullableBooleanSchema,
  maxSubmissionsPerUser: z.number().int().nonnegative().nullable().optional(),
  draftAllowed: OptionalNullableBooleanSchema,
  editableAfterSubmit: OptionalNullableBooleanSchema,
  showAnswersAfterSubmit: OptionalNullableBooleanSchema,
  startTime: OptionalEpochMillisSchema,
  endTime: OptionalEpochMillisSchema,
});

export const GetQuestionnaireForFillingApiRequestSchema = z.strictObject({
  resourceId: NonEmptyStringSchema,
});

export const QuestionnaireDefinitionApiSchema = z.object({
  questionnaireType: QuestionnaireTypeApiSchema.nullable().optional(),
  description: OptionalNullableStringSchema,
  columns: z.array(QuestionnaireColumnApiSchema),
  pages: z.array(QuestionnairePageApiSchema).nullable().optional(),
  completionMessage: OptionalNullableStringSchema,
  submissionPolicy: QuestionnaireSubmissionPolicyApiSchema.nullable().optional(),
});

export const QuestionnaireAnswerApiSchema = z.union([z.string(), z.array(z.string()), z.boolean()]);

export const SubmitQuestionnaireApiRequestSchema = z.strictObject({
  resourceId: NonEmptyStringSchema,
  values: z.record(z.string(), QuestionnaireAnswerApiSchema),
});

export const QuestionnaireSubmitAnswerDetailApiSchema = z.object({
  columnId: NonEmptyStringSchema,
  defaultValue: z.unknown().nullable().optional(),
  answerExplanation: OptionalNullableStringSchema,
});

export const SubmitQuestionnaireApiResponseSchema = z.object({
  submissionId: NonEmptyStringSchema,
  type: QuestionnaireTypeApiSchema,
  answerDetails: z.record(z.string(), QuestionnaireSubmitAnswerDetailApiSchema),
});

export const ListMyQuestionnaireSubmissionsApiRequestSchema = z.strictObject({
  resourceId: NonEmptyStringSchema,
});

export const QuestionnaireSubmissionItemApiSchema = z.object({
  submissionId: NonEmptyStringSchema,
});

export const ListMyQuestionnaireSubmissionsApiResponseSchema = z.array(
  QuestionnaireSubmissionItemApiSchema
);

export const GetQuestionnaireSubmissionApiRequestSchema = z.strictObject({
  resourceId: NonEmptyStringSchema,
  submissionId: NonEmptyStringSchema,
});

export const QuestionnaireSubmissionDetailApiSchema = QuestionnaireDefinitionApiSchema.extend({
  submissionId: NonEmptyStringSchema,
  values: z.record(z.string(), QuestionnaireAnswerApiSchema),
});

export type QuestionnaireColumnApi = z.infer<typeof QuestionnaireColumnApiSchema>;
export type QuestionnaireDefinitionApi = z.infer<typeof QuestionnaireDefinitionApiSchema>;
export type QuestionnaireAnswerApi = z.infer<typeof QuestionnaireAnswerApiSchema>;
export type QuestionnaireTypeApi = z.infer<typeof QuestionnaireTypeApiSchema>;
export type GetQuestionnaireForFillingApiRequest = z.infer<
  typeof GetQuestionnaireForFillingApiRequestSchema
>;
export type SubmitQuestionnaireApiRequest = z.infer<typeof SubmitQuestionnaireApiRequestSchema>;
export type SubmitQuestionnaireApiResponse = z.infer<typeof SubmitQuestionnaireApiResponseSchema>;
export type ListMyQuestionnaireSubmissionsApiRequest = z.infer<
  typeof ListMyQuestionnaireSubmissionsApiRequestSchema
>;
export type QuestionnaireSubmissionItemApi = z.infer<typeof QuestionnaireSubmissionItemApiSchema>;
export type GetQuestionnaireSubmissionApiRequest = z.infer<
  typeof GetQuestionnaireSubmissionApiRequestSchema
>;
export type QuestionnaireSubmissionDetailApi = z.infer<
  typeof QuestionnaireSubmissionDetailApiSchema
>;

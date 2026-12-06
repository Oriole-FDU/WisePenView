import type {
  QuestionnaireColumnApi,
  QuestionnaireDefinitionApi,
  QuestionnaireSubmissionDetailApi,
  SubmitQuestionnaireApiRequest,
  SubmitQuestionnaireApiResponse,
} from '../apis/QuestionnaireApi.schema';
import type {
  QuestionnaireAnswerValues,
  QuestionnaireColumn,
  QuestionnaireDefinition,
  QuestionnaireSubmissionDetail,
  QuestionnaireSubmitResult,
} from '../entity/questionnaire';

const mapOptionalString = (value: string | null | undefined): string | undefined =>
  value ?? undefined;

const mapDecimalBound = (value: number | string | null | undefined): string | undefined =>
  value == null ? undefined : String(value);

function mapColumn(column: QuestionnaireColumnApi): QuestionnaireColumn {
  const base = {
    columnId: column.columnId,
    name: mapOptionalString(column.name),
    description: mapOptionalString(column.description),
    answerExplanation: mapOptionalString(column.answerExplanation),
    required: column.required === true,
    defaultValue: column.defaultValue ?? undefined,
  };

  switch (column.type) {
    case 'TEXT':
      return {
        ...base,
        type: column.type,
        minLength: column.minLength ?? undefined,
        maxLength: column.maxLength ?? undefined,
      };
    case 'CHOICE':
      return {
        ...base,
        type: column.type,
        multiple: column.multiple === true,
        minSelections: column.minSelections ?? undefined,
        maxSelections: column.maxSelections ?? undefined,
        options: column.options.map((option) => ({
          optionId: option.optionId,
          isImage: option.isImage === true,
          content: option.content ?? '',
          other: option.other === true,
        })),
      };
    case 'NUMBER':
      return {
        ...base,
        type: column.type,
        min: mapDecimalBound(column.min),
        max: mapDecimalBound(column.max),
        scale: column.scale ?? undefined,
      };
    case 'DATETIME':
      return {
        ...base,
        type: column.type,
        min: column.min ?? undefined,
        max: column.max ?? undefined,
      };
    case 'BOOLEAN':
      return {
        ...base,
        type: column.type,
        trueLabel: mapOptionalString(column.trueLabel),
        falseLabel: mapOptionalString(column.falseLabel),
      };
    case 'RESOURCE':
      return {
        ...base,
        type: column.type,
        allowedResourceTypes: column.allowedResourceTypes ?? undefined,
        maxResources: column.maxResources ?? undefined,
      };
  }
}

export const mapQuestionnaireDefinitionFromApi = (
  definition: QuestionnaireDefinitionApi
): QuestionnaireDefinition => ({
  // 历史版本没有类型字段，按最初唯一的普通问卷语义兼容。
  questionnaireType: definition.questionnaireType ?? 'QUESTIONNAIRE',
  description: mapOptionalString(definition.description),
  columns: definition.columns.map(mapColumn),
  pages: (definition.pages ?? []).map((page) => ({
    index: page.index ?? undefined,
    title: mapOptionalString(page.title),
    description: mapOptionalString(page.description),
    restartQuestionNumbering: page.restartQuestionNumbering === true,
    items: page.items.map((item) => ({
      index: item.index ?? undefined,
      columnId: item.columnId,
      hidden: item.hidden === true,
    })),
  })),
  completionMessage: mapOptionalString(definition.completionMessage),
  submissionPolicy: definition.submissionPolicy
    ? {
        anonymous: definition.submissionPolicy.anonymous === true,
        maxSubmissionsPerUser: definition.submissionPolicy.maxSubmissionsPerUser ?? undefined,
        draftAllowed: definition.submissionPolicy.draftAllowed === true,
        editableAfterSubmit: definition.submissionPolicy.editableAfterSubmit === true,
        showAnswersAfterSubmit: definition.submissionPolicy.showAnswersAfterSubmit === true,
        startTime: definition.submissionPolicy.startTime ?? undefined,
        endTime: definition.submissionPolicy.endTime ?? undefined,
      }
    : undefined,
});

export const mapQuestionnaireAnswerValuesToApi = (
  values: QuestionnaireAnswerValues
): SubmitQuestionnaireApiRequest['values'] => values;

export const mapQuestionnaireSubmitResponseFromApi = (
  response: SubmitQuestionnaireApiResponse
): QuestionnaireSubmitResult => ({
  submissionId: response.submissionId,
  type: response.type,
  answerDetails: Object.fromEntries(
    Object.entries(response.answerDetails).map(([columnId, detail]) => [
      columnId,
      {
        columnId: detail.columnId,
        defaultValue: detail.defaultValue,
        answerExplanation: detail.answerExplanation ?? undefined,
      },
    ])
  ),
});

export const mapQuestionnaireSubmissionDetailFromApi = (
  response: QuestionnaireSubmissionDetailApi,
  submissionCount: number
): QuestionnaireSubmissionDetail => {
  const definition = mapQuestionnaireDefinitionFromApi(response);
  const answerDetails = Object.fromEntries(
    definition.columns.flatMap((column) => {
      if (column.type !== 'CHOICE' && column.type !== 'BOOLEAN') return [];
      if (column.defaultValue == null && !column.answerExplanation) return [];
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

  return {
    definition,
    submissionId: response.submissionId,
    submissionCount,
    values: response.values,
    result: {
      submissionId: response.submissionId,
      type: definition.questionnaireType,
      answerDetails,
    },
  };
};

export const QuestionnaireServicesMap = {
  mapQuestionnaireDefinitionFromApi,
  mapQuestionnaireAnswerValuesToApi,
  mapQuestionnaireSubmissionDetailFromApi,
  mapQuestionnaireSubmitResponseFromApi,
};

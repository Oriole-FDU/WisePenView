import { QuestionnairesMockDefinition } from './mockdata';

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

async function getQuestionnaireForFilling({ resourceId }: { resourceId: string }) {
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

async function submitQuestionnaire() {
  return {
    submissionId: 'mock-questionnaire-submission',
    type: 'EXAM' as const,
    answerDetails: buildMockAnswerDetails(),
  };
}

export const QuestionnaireApi = {
  getQuestionnaireForFilling,
  submitQuestionnaire,
};

import { QuestionnairesMockDefinition } from './mockdata';

async function getQuestionnaireForFilling({ resourceId }: { resourceId: string }) {
  return {
    ...QuestionnairesMockDefinition,
    description: `问卷 ${resourceId}`,
  };
}

async function submitQuestionnaire() {
  return {
    submissionId: 'mock-questionnaire-submission',
    type: 'QUESTIONNAIRE' as const,
    answerDetails: {},
  };
}

export const QuestionnaireApi = {
  getQuestionnaireForFilling,
  submitQuestionnaire,
};

import type { ReactNode } from 'react';

import type { QuestionnaireFillingState } from '@/components/business/Questionnaire/QuestionnaireFilling/index.type';
import type { EditorTarget } from '@/components/editors/editor.type';

export interface QuestionnaireEditorRuntimeProps {
  children: ReactNode;
  fillingState: QuestionnaireFillingState;
  resourceName: string;
  target: EditorTarget;
}

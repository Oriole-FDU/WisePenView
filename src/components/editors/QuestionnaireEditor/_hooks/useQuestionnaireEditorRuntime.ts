import { useTranslation } from 'react-i18next';

import type { QuestionnaireFillingState } from '@/components/business/Questionnaire/QuestionnaireFilling/index.type';
import { waitForEditor } from '@/components/editors/_runtime/editorRuntime';
import { useEditorRuntime } from '@/components/editors/_runtime/useEditorRuntime';
import type { EditorTarget } from '@/components/editors/editor.type';

interface UseQuestionnaireEditorRuntimeParams {
  fillingState: QuestionnaireFillingState;
  resourceName: string;
  target: EditorTarget;
}

export function useQuestionnaireEditorRuntime({
  fillingState,
  resourceName,
  target,
}: UseQuestionnaireEditorRuntimeParams) {
  const { t } = useTranslation('questionnaire');

  useEditorRuntime(
    {
      openedResource: {
        ...target,
        resourceName,
      },
      loading: false,
      readOnly: false,
      hasUnsavedChanges: fillingState.dirty,
      pendingWork: fillingState.submitting,
      warnBeforeUnload: fillingState.dirty,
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
}

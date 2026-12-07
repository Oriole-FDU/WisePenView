import { useQuestionnaireEditorRuntime } from '../../_hooks/useQuestionnaireEditorRuntime';
import type { QuestionnaireEditorRuntimeProps } from './index.type';

export default function QuestionnaireEditorRuntime({
  children,
  fillingState,
  resourceName,
  target,
}: QuestionnaireEditorRuntimeProps) {
  useQuestionnaireEditorRuntime({
    fillingState,
    resourceName,
    target,
  });
  return children;
}

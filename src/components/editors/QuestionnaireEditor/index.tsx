import { EditorSurfaceProvider } from '../_context';
import QuestionnaireWorkspace from './_parts/QuestionnaireWorkspace';
import type { EditorSurfaceProps } from './index.type';

export default function QuestionnaireEditor(props: EditorSurfaceProps) {
  return (
    <EditorSurfaceProvider {...props} kind="questionnaire">
      <QuestionnaireWorkspace />
    </EditorSurfaceProvider>
  );
}

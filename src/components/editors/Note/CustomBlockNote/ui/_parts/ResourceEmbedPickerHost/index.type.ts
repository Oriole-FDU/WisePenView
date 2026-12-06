import type { ReactNode } from 'react';

import type { CustomBlockNoteEditor } from '../../../registry/noteEditorComposition';

export interface ResourceEmbedPickerHostProps {
  editor: CustomBlockNoteEditor;
  children: ReactNode;
}

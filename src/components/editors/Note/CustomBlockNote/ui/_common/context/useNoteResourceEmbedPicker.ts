import { useRequiredContext } from '@/hooks/useRequiredContext';

import { NoteResourceEmbedPickerContext } from './NoteResourceEmbedPickerContext';

export function useNoteResourceEmbedPicker() {
  return useRequiredContext(NoteResourceEmbedPickerContext, 'NoteResourceEmbedPickerHost');
}

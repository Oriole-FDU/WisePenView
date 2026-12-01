import { createContext } from 'react';

export interface NoteResourceEmbedPickerContextValue {
  openResourceEmbedPicker: (anchorBlockId: string) => void;
}

export const NoteResourceEmbedPickerContext =
  createContext<NoteResourceEmbedPickerContextValue | null>(null);

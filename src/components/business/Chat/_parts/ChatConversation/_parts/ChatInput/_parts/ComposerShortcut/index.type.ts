export interface ComposerShortcutProps {
  id: string;
  kind?: 'skill' | 'file';
  onActivate: () => void;
  onDismiss: () => void;
}

export interface UploadMenuItem {
  id: 'importNote' | 'uploadDocument' | 'uploadVideo';
  label: string;
  disabled?: boolean;
}

export interface UploadMenuProps {
  items: UploadMenuItem[];
  onSelect: (id: UploadMenuItem['id']) => void;
}

export interface CreateMenuItem {
  id: 'folder' | 'drawio' | 'note' | 'importNote' | 'skill' | 'agent' | 'upload' | 'uploadVideo';
  label: string;
  disabled?: boolean;
}

export interface CreateMenuProps {
  disabled?: boolean;
  items: CreateMenuItem[];
  onSelect: (id: CreateMenuItem['id']) => void;
}

export type CreateMenuIconProps = { id: CreateMenuItem['id'] };

export interface CreateMenuItem {
  id: 'folder' | 'note' | 'drawio' | 'skill' | 'agent';
  label: string;
  disabled?: boolean;
}

export interface CreateMenuProps {
  disabled?: boolean;
  items: CreateMenuItem[];
  onSelect: (id: CreateMenuItem['id']) => void;
}

export type CreateMenuIconProps = { id: CreateMenuItem['id'] };

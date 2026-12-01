import type { ResourceIconType } from '@/domains/Resource';

export interface ResourceEmbedHeaderProps {
  resourceName: string;
  resourceType: string;
  resourceIconType?: ResourceIconType;
  collapsed: boolean;
  noteReadOnly: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  onOpen: () => void;
}

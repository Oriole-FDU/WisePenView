import type { ComponentType } from 'react';

import type { ResourceEmbedViewKind } from '@/components/business/Resource/resourceEmbedCapabilities';

export interface ResourceEmbedAdapterViewProps {
  resourceId: string;
  resourceType: string;
  fallbackHref: string;
  collapsed: boolean;
  noteReadOnly: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

export interface ResourceEmbedAdapter {
  kind: ResourceEmbedViewKind;
  View: ComponentType<ResourceEmbedAdapterViewProps>;
}

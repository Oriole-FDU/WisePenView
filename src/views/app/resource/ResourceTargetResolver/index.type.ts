import type { ReactNode } from 'react';

import type { EditorPresentation } from '@/components/editors';
import type { ResourceTarget } from '@/domains/Resource/model/resourceTarget';

export interface ResourceTargetResolverProps {
  target: ResourceTarget;
  renderContent?: (content: ReactNode, presentation: EditorPresentation) => ReactNode;
  onTargetChange: (target: ResourceTarget) => void;
  onClose: () => void;
}

export interface UnsupportedResourceProps extends ResourceTarget {
  message?: string;
  onClose: () => void;
}

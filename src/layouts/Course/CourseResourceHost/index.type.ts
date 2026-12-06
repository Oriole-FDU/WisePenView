import type { ReactNode } from 'react';

import type { ResourceTarget } from '@/domains/Resource';
import type { ResourceTargetResolverProps } from '@/views/app/resource/ResourceTargetResolver/index.type';

export interface CourseResourceHostProps {
  courseId: string;
  target: ResourceTarget;
  fallbackHeader: ReactNode;
  renderContent?: ResourceTargetResolverProps['renderContent'];
  onTargetChange: (target: ResourceTarget) => void;
  onClose: () => void;
}

import type { ReactNode } from 'react';

import type { CourseOutlineNode } from '@/domains/Course';

import type { CourseOutlineResourcePageState } from '../../_common/model';

export interface CourseOutlinePanelProps {
  nodes: CourseOutlineNode[];
  allNodes: CourseOutlineNode[];
  query: string;
  selectedId?: string;
  selectedChapterId?: string;
  stateContent?: ReactNode;
  resourcePageStateMap: Map<string, CourseOutlineResourcePageState>;
  onSelect: (nodeId: string) => void;
  onQueryChange: (query: string) => void;
  onExpand: (nodeId: string) => void;
  onLoadMore: (nodeId: string) => void;
}

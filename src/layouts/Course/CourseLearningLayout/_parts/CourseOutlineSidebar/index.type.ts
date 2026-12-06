import type { CourseOutline, CourseOutlineNode } from '@/domains/Course';

import type { CourseOutlineResourcePageState } from '../../_common/model';
import type { RefreshCourseOutline } from '../../_common/resourcePages';

export interface CourseOutlineSidebarProps {
  courseId: string;
  courseName: string;
  editable: boolean;
  nodes: CourseOutlineNode[];
  allNodes: CourseOutlineNode[];
  selectedNodeId?: string;
  selectedChapterId?: string;
  searchQuery: string;
  status?: CourseOutline['status'];
  loading: boolean;
  error?: Error;
  resourcePageStateMap: Map<string, CourseOutlineResourcePageState>;
  onSearchQueryChange: (value: string) => void;
  onSelectNode: (nodeId: string) => void;
  onOpenCourseHome?: () => void;
  onExpandNode: (nodeId: string) => void;
  onLoadMoreResources: (nodeId: string) => void;
  onRefresh: RefreshCourseOutline;
  onRetry: () => void;
}

export interface CourseOutlineResourcePageTitleProps {
  state: CourseOutlineResourcePageState;
  onLoadMore: () => void;
}

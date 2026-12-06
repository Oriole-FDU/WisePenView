import type { CourseOutlineTab } from '../../_common/outlinePanel.type';

export interface CourseOutlineHeaderProps {
  courseTitle: string;
  activeTab?: CourseOutlineTab;
  resourceAvailable: boolean;
  returnHref: string;
  onReturn: () => void;
  onPanelChange: (tab: CourseOutlineTab) => void;
}

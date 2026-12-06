import type { CourseOutline } from '@/domains/Course';

export interface CourseOutlineStateProps {
  loading: boolean;
  error?: Error;
  linkFailed?: boolean;
  status?: CourseOutline['status'];
  hasChapters: boolean;
  hasSelection: boolean;
  onRetry: () => void;
}

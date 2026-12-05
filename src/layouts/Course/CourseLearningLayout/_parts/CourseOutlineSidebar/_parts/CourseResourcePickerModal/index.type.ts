export interface CourseResourcePickerModalProps {
  isOpen: boolean;
  targetName: string;
  onOpenChange: (open: boolean) => void;
  onMount: (resourceIds: string[]) => Promise<void>;
}

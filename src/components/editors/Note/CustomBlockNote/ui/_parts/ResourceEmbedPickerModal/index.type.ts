import type { DriveResourceNode } from '@/domains/Drive';

/** 资源选择 modal 的公开契约。 */
export interface ResourceEmbedPickerModalProps {
  onOpenChange: (open: boolean) => void;
  onConfirm: (resource: DriveResourceNode) => void;
}

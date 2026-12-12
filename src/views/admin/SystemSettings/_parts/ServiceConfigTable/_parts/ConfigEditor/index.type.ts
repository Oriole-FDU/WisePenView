import type { BusinessConfig } from '@/domains/Admin';

export interface ConfigEditorProps {
  config: BusinessConfig;
  revision: string;
  onClose: (refresh: boolean) => void;
}

import type { ChatInputCapabilityOptions } from '@/domains/ChatConfig';

import type { VoiceInputProps } from '../VoiceInput';

export interface InputToolbarProps {
  capabilityOptions?: ChatInputCapabilityOptions;
  capabilityOptionsLoading: boolean;
  sendDisabled: boolean;
  sending: boolean;
  voiceInputProps: VoiceInputProps;
  /** 侧栏窄宽时模型选择仅显示图标 */
  modelIconOnly: boolean;
  onSend: () => void;
  onCancel?: () => void | Promise<void>;
}

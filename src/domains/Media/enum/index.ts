import type { EnumValue } from '@/utils/type/enum';
import { defineEnum } from '@/utils/type/enum';

export const MEDIA_PROCESS = defineEnum([
  'UPLOADING',
  'UPLOADED',
  'PROCESSING',
  'REGISTERING_RES',
  'READY',
  'TRANSFER_TIMEOUT',
  'REGISTERING_RES_TIMEOUT',
  'FAILED',
] as const);

export type MediaProcessStatusValue = EnumValue<typeof MEDIA_PROCESS>;

const MEDIA_TERMINAL_STATUSES = new Set<MediaProcessStatusValue>([
  MEDIA_PROCESS.READY,
  MEDIA_PROCESS.TRANSFER_TIMEOUT,
  MEDIA_PROCESS.REGISTERING_RES_TIMEOUT,
  MEDIA_PROCESS.FAILED,
]);

const MEDIA_RETRYABLE_STATUSES = new Set<MediaProcessStatusValue>([
  MEDIA_PROCESS.REGISTERING_RES_TIMEOUT,
  MEDIA_PROCESS.FAILED,
]);

const MEDIA_CANCELABLE_STATUSES = new Set<MediaProcessStatusValue>([
  MEDIA_PROCESS.UPLOADING,
  MEDIA_PROCESS.UPLOADED,
  MEDIA_PROCESS.TRANSFER_TIMEOUT,
  MEDIA_PROCESS.REGISTERING_RES_TIMEOUT,
  MEDIA_PROCESS.FAILED,
]);

export const isMediaTerminalStatus = (status: MediaProcessStatusValue): boolean =>
  MEDIA_TERMINAL_STATUSES.has(status);

export const isMediaRetryableStatus = (status: MediaProcessStatusValue): boolean =>
  MEDIA_RETRYABLE_STATUSES.has(status);

export const isMediaCancelableStatus = (status: MediaProcessStatusValue): boolean =>
  MEDIA_CANCELABLE_STATUSES.has(status);

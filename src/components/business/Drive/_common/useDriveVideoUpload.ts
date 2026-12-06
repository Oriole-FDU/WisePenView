import { toast } from '@heroui/react';
import { useTranslation } from 'react-i18next';

import { useMediaService } from '@/domains';
import {
  isMediaTerminalStatus,
  MEDIA_PROCESS,
  VIDEO_ALLOWED_EXTENSIONS,
  type VideoAllowedExtension,
} from '@/domains/Media';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage, reportError } from '@/utils/error';
import { parseExtension } from '@/utils/file/parseExtension';
import { createUuid } from '@/utils/random/createUuid';

import { useDriveUploadQueueStore } from '../_store/useDriveUploadQueueStore';

const VIDEO_ALLOWED_EXTENSION_SET = new Set<string>(VIDEO_ALLOWED_EXTENSIONS);
export const DRIVE_VIDEO_FILE_ACCEPT = '.mp4,.mov,.webm,.m4v';
const UPLOAD_STATUS_SYNC_DELAY_MS = 3000;
const PROCESS_STATUS_SYNC_INTERVAL_MS = 3000;
const PROCESS_STATUS_SYNC_MAX_ATTEMPTS = 100;
const QUEUE_DONE_VISIBLE_DELAY_MS = 900;

interface UseDriveVideoUploadParams {
  pathTagId?: string;
  onSuccess?: () => void;
}

const isSupportedVideo = (file: File): boolean => {
  try {
    return VIDEO_ALLOWED_EXTENSION_SET.has(parseExtension(file.name) as VideoAllowedExtension);
  } catch {
    return false;
  }
};

export const getSupportedDriveVideoFiles = (files: File[]): File[] =>
  files.filter(isSupportedVideo);

/** 将本地视频加入 Drive 上传队列，并等待媒体服务完成转码与资源注册。 */
export function useDriveVideoUpload({ pathTagId, onSuccess }: UseDriveVideoUploadParams) {
  const { t } = useTranslation('drive');
  const mediaService = useMediaService();
  const startUploads = useDriveUploadQueueStore((state) => state.startUploads);
  const updateQueuedUpload = useDriveUploadQueueStore((state) => state.updateUpload);
  const removeQueuedUpload = useDriveUploadQueueStore((state) => state.removeUpload);

  const completeQueuedUpload = (uploadId: string) => {
    updateQueuedUpload(uploadId, { phase: 'done' });
    window.setTimeout(() => removeQueuedUpload(uploadId), QUEUE_DONE_VISIBLE_DELAY_MS);
  };

  const waitForTerminalStatus = async (mediaId: string) => {
    for (let attempt = 1; attempt <= PROCESS_STATUS_SYNC_MAX_ATTEMPTS; attempt += 1) {
      const status = await mediaService.syncMediaStatus(mediaId);
      if (isMediaTerminalStatus(status.status)) return status;
      if (attempt < PROCESS_STATUS_SYNC_MAX_ATTEMPTS) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, PROCESS_STATUS_SYNC_INTERVAL_MS);
        });
      }
    }
    return null;
  };

  const settleUploadedVideo = async (mediaId: string, uploadId: string) => {
    const status = await waitForTerminalStatus(mediaId);
    if (!status) {
      removeQueuedUpload(uploadId);
      toast.warning(t('videoUpload.feedback.stillProcessing'));
      return;
    }
    if (status.status === MEDIA_PROCESS.READY) {
      completeQueuedUpload(uploadId);
      onSuccess?.();
      return;
    }
    updateQueuedUpload(uploadId, {
      phase: 'failed',
      errorMessage: status.errorMessage ?? t(`uploadQueue.status.media.${status.status}`),
    });
  };

  const scheduleUploadSettlement = (mediaId: string, uploadId: string) => {
    window.setTimeout(() => {
      void settleUploadedVideo(mediaId, uploadId).catch((error: unknown) => {
        removeQueuedUpload(uploadId);
        reportError(error, {
          toast: 'warning',
          message: (message) => t('videoUpload.feedback.statusUnknown', { message }),
        });
      });
    }, UPLOAD_STATUS_SYNC_DELAY_MS);
  };

  const { run: queueVideos } = useApi(
    async (files: File[], targetPathTagId?: string) => {
      const uploadPathTagId = targetPathTagId ?? pathTagId;
      if (!uploadPathTagId) return 0;

      const supportedFiles = getSupportedDriveVideoFiles(files);
      if (supportedFiles.length !== files.length) {
        toast.warning(t('videoUpload.feedback.unsupportedType'));
      }
      if (supportedFiles.length === 0) return 0;

      const uploadIds = supportedFiles.map(() => createUuid());
      startUploads(
        supportedFiles.map((file, index) => ({
          id: uploadIds[index],
          kind: 'video',
          filename: file.name,
          fileType: parseExtension(file.name),
          size: file.size,
          phase: 'hashing',
          progress: 0,
        }))
      );

      await Promise.all(
        supportedFiles.map(async (file, index) => {
          const uploadId = uploadIds[index];
          try {
            const mediaId = await mediaService.uploadVideo({
              file,
              pathTagId: uploadPathTagId,
              onUploadInitialized: (payload) => {
                updateQueuedUpload(uploadId, {
                  taskId: payload.mediaId,
                  phase: payload.flashUploaded ? 'confirming' : 'uploading',
                  progress: 0,
                });
              },
              onUploadProgress: (progress) => {
                updateQueuedUpload(uploadId, { phase: 'uploading', progress });
              },
            });
            updateQueuedUpload(uploadId, { taskId: mediaId, phase: 'confirming' });
            scheduleUploadSettlement(mediaId, uploadId);
          } catch (error) {
            updateQueuedUpload(uploadId, {
              phase: 'failed',
              errorMessage: parseErrorMessage(error),
            });
            throw error;
          }
        })
      );
      return supportedFiles.length;
    },
    { manual: true }
  );

  return { queueVideos };
}

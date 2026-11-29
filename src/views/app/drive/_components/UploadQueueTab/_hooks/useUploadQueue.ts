import { toast } from '@heroui/react';
import { useInterval, useMount, useUnmount } from 'ahooks';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  type DriveUploadQueueKind,
  useDriveUploadQueueStore,
} from '@/components/business/Drive/_store/useDriveUploadQueueStore';
import { useDocumentService, useMediaService } from '@/domains';
import type { PendingDocItem } from '@/domains/Document';
import { DOCUMENT_PROCESS, isDocumentTerminalStatus } from '@/domains/Document';
import type { PendingMediaItem } from '@/domains/Media';
import { isMediaTerminalStatus, MEDIA_PROCESS } from '@/domains/Media';
import { useApi } from '@/hooks/useApi';

import {
  buildUploadQueueRows,
  isActiveLocalUpload,
  mapCompletedPendingDocumentToRow,
  mapCompletedPendingMediaToRow,
  type UploadQueueRow,
} from '../_common/uploadQueueModel';

const REFRESH_INTERVAL_MS = 5000;
const COMPLETED_ROW_VISIBLE_DELAY_MS = 1500;

export function useUploadQueue() {
  const { t } = useTranslation('drive');
  const documentService = useDocumentService();
  const mediaService = useMediaService();
  const localUploads = useDriveUploadQueueStore((state) => state.uploads);
  const completedRowKeysRef = useRef<Set<string>>(new Set());
  const completedRowTimerIdsRef = useRef<Set<number>>(new Set());
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocItem[]>([]);
  const [pendingMedia, setPendingMedia] = useState<PendingMediaItem[]>([]);
  const [completedRows, setCompletedRows] = useState<UploadQueueRow[]>([]);
  const [pollingActive, setPollingActive] = useState(false);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const [cancelingKey, setCancelingKey] = useState<string | null>(null);
  const hasActiveLocalUploads = localUploads.some(isActiveLocalUpload);

  const enqueueCompletedRows = (rows: UploadQueueRow[]) => {
    const freshRows = rows.filter((row) => {
      if (completedRowKeysRef.current.has(row.queueRowKey)) return false;
      completedRowKeysRef.current.add(row.queueRowKey);
      return true;
    });
    if (freshRows.length === 0) return;

    setCompletedRows((previousRows) => [...previousRows, ...freshRows]);
    const rowKeys = new Set(freshRows.map((row) => row.queueRowKey));
    const timerId = window.setTimeout(() => {
      completedRowTimerIdsRef.current.delete(timerId);
      setCompletedRows((previousRows) =>
        previousRows.filter((row) => !rowKeys.has(row.queueRowKey))
      );
    }, COMPLETED_ROW_VISIBLE_DELAY_MS);
    completedRowTimerIdsRef.current.add(timerId);
  };

  const {
    run: fetchPendingList,
    loading: listLoading,
    cancel: cancelListRequest,
  } = useApi(
    async () => {
      const [nextDocuments, listedMedia] = await Promise.all([
        documentService.listPendingDocs(),
        mediaService.listPendingMedia(),
      ]);
      const nextMedia = await Promise.all(
        listedMedia.map(async (item) =>
          item.mediaStatus.status === MEDIA_PROCESS.UPLOADING
            ? { ...item, mediaStatus: await mediaService.syncMediaStatus(item.mediaId) }
            : item
        )
      );
      return [nextDocuments, nextMedia] as const;
    },
    {
      manual: true,
      onSuccess: ([nextDocuments, nextMedia]) => {
        const readyRows = [
          ...nextDocuments.flatMap((item) =>
            item.documentStatus.status === DOCUMENT_PROCESS.READY
              ? [mapCompletedPendingDocumentToRow(item, t)]
              : []
          ),
          ...nextMedia.flatMap((item) =>
            item.mediaStatus.status === MEDIA_PROCESS.READY
              ? [mapCompletedPendingMediaToRow(item, t)]
              : []
          ),
        ];
        const nextPendingDocuments = nextDocuments.filter(
          (item) => item.documentStatus.status !== DOCUMENT_PROCESS.READY
        );
        const nextPendingMedia = nextMedia.filter(
          (item) => item.mediaStatus.status !== MEDIA_PROCESS.READY
        );

        setPendingDocuments(nextPendingDocuments);
        setPendingMedia(nextPendingMedia);
        if (readyRows.length > 0) {
          removeMatchingLocalUploads(readyRows);
          enqueueCompletedRows(readyRows);
        }
        setPollingActive(
          nextPendingDocuments.some(
            (item) => !isDocumentTerminalStatus(item.documentStatus.status)
          ) || nextPendingMedia.some((item) => !isMediaTerminalStatus(item.mediaStatus.status))
        );
      },
      onErrorEffect: () => {
        setPollingActive(false);
      },
    }
  );

  const { run: retryPendingUpload, cancel: cancelRetryRequest } = useApi(
    async (kind: DriveUploadQueueKind, taskId: string) => {
      if (kind === 'document') {
        await documentService.retryPendingDoc(taskId);
        return;
      }
      await mediaService.retryMediaProcess(taskId);
    },
    {
      manual: true,
      onBefore: ([kind, taskId]) => {
        setRetryingKey(kind && taskId ? getTaskKey(kind, taskId) : null);
      },
      onSuccess: () => {
        toast.success(t('uploadQueue.feedback.retrySubmitted'));
        fetchPendingList();
      },
      onFinally: () => {
        setRetryingKey(null);
      },
    }
  );

  const { run: cancelPendingUpload, cancel: cancelCancelRequest } = useApi(
    async (kind: DriveUploadQueueKind, taskId: string) => {
      if (kind === 'document') {
        await documentService.cancelPendingDoc(taskId);
        return;
      }
      await mediaService.cancelMediaProcess(taskId);
    },
    {
      manual: true,
      onBefore: ([kind, taskId]) => {
        setCancelingKey(kind && taskId ? getTaskKey(kind, taskId) : null);
      },
      onSuccess: () => {
        toast.success(t('uploadQueue.feedback.canceled'));
        fetchPendingList();
      },
      onFinally: () => {
        setCancelingKey(null);
      },
    }
  );

  useMount(() => {
    fetchPendingList();
  });

  useInterval(
    () => {
      if (!listLoading) {
        fetchPendingList();
      }
    },
    pollingActive || hasActiveLocalUploads ? REFRESH_INTERVAL_MS : undefined
  );

  useUnmount(() => {
    cancelListRequest();
    cancelRetryRequest();
    cancelCancelRequest();
    completedRowTimerIdsRef.current.forEach((timerId) => window.clearTimeout(timerId));
    completedRowTimerIdsRef.current.clear();
  });

  return {
    items: buildUploadQueueRows(localUploads, pendingDocuments, pendingMedia, completedRows, t),
    listLoading,
    retryingKey,
    cancelingKey,
    retryPendingUpload,
    cancelPendingUpload,
  };
}

function removeMatchingLocalUploads(rows: UploadQueueRow[]): void {
  const completedTaskKeys = new Set(
    rows.flatMap((row) => (row.taskId ? [getTaskKey(row.taskKind, row.taskId)] : []))
  );
  if (completedTaskKeys.size === 0) return;

  const { uploads, removeUpload } = useDriveUploadQueueStore.getState();
  uploads.forEach((upload) => {
    if (upload.taskId && completedTaskKeys.has(getTaskKey(upload.kind, upload.taskId))) {
      removeUpload(upload.id);
    }
  });
}

function getTaskKey(kind: DriveUploadQueueKind, taskId: string): string {
  return `${kind}:${taskId}`;
}

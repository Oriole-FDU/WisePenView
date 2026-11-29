import type { TFunction } from 'i18next';

import type {
  DriveUploadQueueItem,
  DriveUploadQueueKind,
} from '@/components/business/Drive/_store/useDriveUploadQueueStore';
import type { DocumentProcessStatus, PendingDocItem } from '@/domains/Document';
import {
  DOCUMENT_PROCESS,
  isDocumentCancelableStatus,
  isDocumentRetryableStatus,
} from '@/domains/Document';
import type { MediaProcessStatus, PendingMediaItem } from '@/domains/Media';
import { isMediaCancelableStatus, isMediaRetryableStatus, MEDIA_PROCESS } from '@/domains/Media';

export type UploadProgressPresentation =
  | { kind: 'loading'; label: string }
  | { kind: 'progress'; label: string; progress: number }
  | { kind: 'done'; label: string }
  | { kind: 'error'; label: string };

export type UploadQueueRow = {
  queueRowKey: string;
  taskKind: DriveUploadQueueKind;
  taskId?: string;
  documentName: string;
  fileType: string;
  size: number;
  presentation: UploadProgressPresentation;
  retryable: boolean;
  cancelable: boolean;
};

const documentStatusKeyMap: Record<string, string> = {
  [DOCUMENT_PROCESS.UPLOADING]: 'uploadQueue.status.document.UPLOADING',
  [DOCUMENT_PROCESS.UPLOADED]: 'uploadQueue.status.document.UPLOADED',
  [DOCUMENT_PROCESS.CONVERTING_AND_PARSING]: 'uploadQueue.status.document.CONVERTING_AND_PARSING',
  [DOCUMENT_PROCESS.REGISTERING_RES]: 'uploadQueue.status.document.REGISTERING_RES',
  [DOCUMENT_PROCESS.READY]: 'uploadQueue.status.document.READY',
  [DOCUMENT_PROCESS.TRANSFER_TIMEOUT]: 'uploadQueue.status.document.TRANSFER_TIMEOUT',
  [DOCUMENT_PROCESS.REGISTERING_RES_TIMEOUT]: 'uploadQueue.status.document.REGISTERING_RES_TIMEOUT',
  [DOCUMENT_PROCESS.FAILED]: 'uploadQueue.status.document.FAILED',
};

const mediaStatusKeyMap: Record<string, string> = {
  [MEDIA_PROCESS.UPLOADING]: 'uploadQueue.status.media.UPLOADING',
  [MEDIA_PROCESS.UPLOADED]: 'uploadQueue.status.media.UPLOADED',
  [MEDIA_PROCESS.PROCESSING]: 'uploadQueue.status.media.PROCESSING',
  [MEDIA_PROCESS.REGISTERING_RES]: 'uploadQueue.status.media.REGISTERING_RES',
  [MEDIA_PROCESS.READY]: 'uploadQueue.status.media.READY',
  [MEDIA_PROCESS.TRANSFER_TIMEOUT]: 'uploadQueue.status.media.TRANSFER_TIMEOUT',
  [MEDIA_PROCESS.REGISTERING_RES_TIMEOUT]: 'uploadQueue.status.media.REGISTERING_RES_TIMEOUT',
  [MEDIA_PROCESS.FAILED]: 'uploadQueue.status.media.FAILED',
};

const getTaskKey = (kind: DriveUploadQueueKind, taskId: string): string => `${kind}:${taskId}`;

export function buildUploadQueueRows(
  localUploads: DriveUploadQueueItem[],
  pendingDocuments: PendingDocItem[],
  pendingMedia: PendingMediaItem[],
  completedRows: UploadQueueRow[],
  t: TFunction<'drive'>
): UploadQueueRow[] {
  const localUploadByTask = new Map<string, DriveUploadQueueItem>();
  localUploads.forEach((upload) => {
    if (upload.taskId) localUploadByTask.set(getTaskKey(upload.kind, upload.taskId), upload);
  });

  const backendTaskKeys = new Set([
    ...pendingDocuments.map((item) => getTaskKey('document', item.documentId)),
    ...pendingMedia.map((item) => getTaskKey('video', item.mediaId)),
    ...completedRows.flatMap((item) =>
      item.taskId ? [getTaskKey(item.taskKind, item.taskId)] : []
    ),
  ]);
  const localRows = localUploads
    .filter(
      (upload) => !upload.taskId || !backendTaskKeys.has(getTaskKey(upload.kind, upload.taskId))
    )
    .map((upload) => mapLocalUploadToRow(upload, t));
  const documentRows = pendingDocuments.map((item) =>
    mapPendingDocumentToRow(item, localUploadByTask.get(getTaskKey('document', item.documentId)), t)
  );
  const mediaRows = pendingMedia.map((item) =>
    mapPendingMediaToRow(item, localUploadByTask.get(getTaskKey('video', item.mediaId)), t)
  );
  const activeRows = [...localRows, ...documentRows, ...mediaRows];
  const activeRowKeys = new Set(activeRows.map((row) => row.queueRowKey));

  return [...completedRows.filter((row) => !activeRowKeys.has(row.queueRowKey)), ...activeRows];
}

export function mapCompletedPendingDocumentToRow(
  item: PendingDocItem,
  t: TFunction<'drive'>
): UploadQueueRow {
  return {
    queueRowKey: getPendingDocumentRowKey(item),
    taskKind: 'document',
    taskId: item.documentId,
    documentName: item.uploadMeta.documentName,
    fileType: item.uploadMeta.fileType,
    size: item.uploadMeta.size,
    presentation: { kind: 'done', label: t('uploadQueue.status.done') },
    retryable: false,
    cancelable: false,
  };
}

export function mapCompletedPendingMediaToRow(
  item: PendingMediaItem,
  t: TFunction<'drive'>
): UploadQueueRow {
  return {
    queueRowKey: getPendingMediaRowKey(item),
    taskKind: 'video',
    taskId: item.mediaId,
    documentName: item.uploadMeta.originalFilename,
    fileType: item.uploadMeta.sourceExtension,
    size: item.uploadMeta.size,
    presentation: { kind: 'done', label: t('uploadQueue.status.done') },
    retryable: false,
    cancelable: false,
  };
}

export function isActiveLocalUpload(upload: DriveUploadQueueItem): boolean {
  return (
    upload.phase === 'hashing' || upload.phase === 'uploading' || upload.phase === 'confirming'
  );
}

export function formatFileType(fileType: string): string {
  const value = fileType.toUpperCase();
  return value === '' ? 'UNKNOWN' : value;
}

function mapLocalUploadToRow(upload: DriveUploadQueueItem, t: TFunction<'drive'>): UploadQueueRow {
  return {
    queueRowKey: `local:${upload.id}`,
    taskKind: upload.kind,
    taskId: upload.taskId,
    documentName: upload.filename,
    fileType: upload.fileType,
    size: upload.size,
    presentation: resolveLocalUploadPresentation(upload, t),
    retryable: false,
    cancelable: false,
  };
}

function mapPendingDocumentToRow(
  item: PendingDocItem,
  localUpload: DriveUploadQueueItem | undefined,
  t: TFunction<'drive'>
): UploadQueueRow {
  const status = item.documentStatus.status;
  return {
    queueRowKey: getPendingDocumentRowKey(item),
    taskKind: 'document',
    taskId: item.documentId,
    documentName: item.uploadMeta.documentName,
    fileType: item.uploadMeta.fileType,
    size: item.uploadMeta.size,
    presentation: resolvePendingDocumentPresentation(item.documentStatus, localUpload, t),
    retryable: isDocumentRetryableStatus(status),
    cancelable: isDocumentCancelableStatus(status),
  };
}

function mapPendingMediaToRow(
  item: PendingMediaItem,
  localUpload: DriveUploadQueueItem | undefined,
  t: TFunction<'drive'>
): UploadQueueRow {
  const status = item.mediaStatus.status;
  return {
    queueRowKey: getPendingMediaRowKey(item),
    taskKind: 'video',
    taskId: item.mediaId,
    documentName: item.uploadMeta.originalFilename,
    fileType: item.uploadMeta.sourceExtension,
    size: item.uploadMeta.size,
    presentation: resolvePendingMediaPresentation(item.mediaStatus, localUpload, t),
    retryable: isMediaRetryableStatus(status),
    cancelable: isMediaCancelableStatus(status),
  };
}

function resolveLocalUploadPresentation(
  upload: DriveUploadQueueItem,
  t: TFunction<'drive'>
): UploadProgressPresentation {
  if (upload.phase === 'hashing') {
    return { kind: 'loading', label: t('uploadQueue.status.hashing') };
  }
  if (upload.phase === 'uploading') {
    return {
      kind: 'progress',
      label: t('uploadQueue.status.uploading'),
      progress: upload.progress,
    };
  }
  if (upload.phase === 'confirming') {
    return { kind: 'loading', label: t('uploadQueue.status.processing') };
  }
  if (upload.phase === 'done') {
    return { kind: 'done', label: t('uploadQueue.status.done') };
  }
  return { kind: 'error', label: upload.errorMessage ?? t('uploadQueue.status.failed') };
}

function resolvePendingDocumentPresentation(
  documentStatus: DocumentProcessStatus,
  localUpload: DriveUploadQueueItem | undefined,
  t: TFunction<'drive'>
): UploadProgressPresentation {
  if (localUpload?.phase === 'failed') {
    return { kind: 'error', label: localUpload.errorMessage ?? t('uploadQueue.status.failed') };
  }
  if (
    documentStatus.status === DOCUMENT_PROCESS.FAILED ||
    documentStatus.status === DOCUMENT_PROCESS.TRANSFER_TIMEOUT ||
    documentStatus.status === DOCUMENT_PROCESS.REGISTERING_RES_TIMEOUT
  ) {
    return {
      kind: 'error',
      label:
        documentStatus.errorMessage ??
        t(documentStatusKeyMap[documentStatus.status] ?? 'uploadQueue.status.document.FAILED'),
    };
  }
  if (documentStatus.status === DOCUMENT_PROCESS.READY || localUpload?.phase === 'done') {
    return { kind: 'done', label: t('uploadQueue.status.done') };
  }
  if (documentStatus.status === DOCUMENT_PROCESS.UPLOADING && localUpload?.phase === 'uploading') {
    return {
      kind: 'progress',
      label: t('uploadQueue.status.uploading'),
      progress: localUpload.progress,
    };
  }
  if (documentStatus.status === DOCUMENT_PROCESS.UPLOADING) {
    return { kind: 'loading', label: t('uploadQueue.status.uploading') };
  }
  return { kind: 'loading', label: t('uploadQueue.status.processing') };
}

function resolvePendingMediaPresentation(
  mediaStatus: MediaProcessStatus,
  localUpload: DriveUploadQueueItem | undefined,
  t: TFunction<'drive'>
): UploadProgressPresentation {
  if (localUpload?.phase === 'failed') {
    return { kind: 'error', label: localUpload.errorMessage ?? t('uploadQueue.status.failed') };
  }
  if (
    mediaStatus.status === MEDIA_PROCESS.FAILED ||
    mediaStatus.status === MEDIA_PROCESS.TRANSFER_TIMEOUT ||
    mediaStatus.status === MEDIA_PROCESS.REGISTERING_RES_TIMEOUT
  ) {
    return {
      kind: 'error',
      label:
        mediaStatus.errorMessage ??
        t(mediaStatusKeyMap[mediaStatus.status] ?? 'uploadQueue.status.media.FAILED'),
    };
  }
  if (mediaStatus.status === MEDIA_PROCESS.READY || localUpload?.phase === 'done') {
    return { kind: 'done', label: t('uploadQueue.status.done') };
  }
  if (mediaStatus.status === MEDIA_PROCESS.UPLOADING && localUpload?.phase === 'uploading') {
    return {
      kind: 'progress',
      label: t('uploadQueue.status.uploading'),
      progress: localUpload.progress,
    };
  }
  if (mediaStatus.status === MEDIA_PROCESS.UPLOADING) {
    return { kind: 'loading', label: t('uploadQueue.status.uploading') };
  }
  return {
    kind: 'loading',
    label: t(mediaStatusKeyMap[mediaStatus.status] ?? 'uploadQueue.status.processing'),
  };
}

function getPendingDocumentRowKey(item: PendingDocItem): string {
  return `pending:document:${item.documentId}`;
}

function getPendingMediaRowKey(item: PendingMediaItem): string {
  return `pending:video:${item.mediaId}`;
}

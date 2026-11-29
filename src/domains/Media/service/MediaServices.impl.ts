import { MediaApi, putOssPresignedUrl } from '@domain-apis';

import { buildApiUrl } from '@/apis/buildApiUrl';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';
import { computeFileMd5 } from '@/utils/file/computeFileMd5';
import { parseExtension } from '@/utils/file/parseExtension';
import { normalizeNonNegativeNumber } from '@/utils/normalize/normalizeNumber';

import { MediaServicesMap } from '../mapper/MediaServices.map';
import type { IMediaService, UploadVideoParams, VideoAllowedExtension } from './index.type';
import { VIDEO_ALLOWED_EXTENSIONS } from './index.type';

const VIDEO_ALLOWED_EXTENSION_SET = new Set<string>(VIDEO_ALLOWED_EXTENSIONS);

const isAllowedVideoExtension = (value: string): value is VideoAllowedExtension =>
  VIDEO_ALLOWED_EXTENSION_SET.has(value);

const readVideoExtension = (file: File): VideoAllowedExtension => {
  const extension = parseExtension(file.name);
  if (!isAllowedVideoExtension(extension) || file.size <= 0) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.MEDIA_UNSUPPORTED_TYPE,
      source: 'client',
      meta: { filename: file.name },
    });
  }
  return extension;
};

const uploadVideo = async (params: UploadVideoParams): Promise<string> => {
  const { file, pathTagId, onUploadInitialized, onUploadProgress } = params;
  const extension = readVideoExtension(file);
  const md5 = await computeFileMd5(file);
  const init = await MediaApi.uploadMedia(
    MediaServicesMap.mapUploadMediaToApi({
      filename: file.name,
      extension,
      md5,
      expectedSize: file.size,
      pathTagId,
    })
  );

  if (init == null) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.MEDIA_UPLOAD_INIT_EMPTY,
      source: 'client',
    });
  }

  onUploadInitialized?.({ mediaId: init.mediaId, flashUploaded: init.flashUploaded });
  if (init.flashUploaded) return init.mediaId;

  if (!init.putUrl || !init.callbackHeader) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.MEDIA_UPLOAD_URL_INVALID,
      source: 'client',
    });
  }

  await putOssPresignedUrl({
    putUrl: init.putUrl,
    body: file,
    callbackHeader: init.callbackHeader,
    onProgress: onUploadProgress,
  });
  return init.mediaId;
};

const listPendingMedia: IMediaService['listPendingMedia'] = async () => {
  const data = await MediaApi.listPendingMedia();
  return data.map(MediaServicesMap.mapPendingMediaItemFromApi);
};

const syncMediaStatus: IMediaService['syncMediaStatus'] = async (mediaId) => {
  const data = await MediaApi.syncMediaStatus({ mediaId });
  return MediaServicesMap.mapMediaProcessStatusFromApi(data);
};

const retryMediaProcess: IMediaService['retryMediaProcess'] = async (mediaId) => {
  await MediaApi.retryMediaProcess({ mediaId });
};

const cancelMediaProcess: IMediaService['cancelMediaProcess'] = async (mediaId) => {
  await MediaApi.cancelMediaProcess({ mediaId });
};

const getMediaInfo: IMediaService['getMediaInfo'] = async (resourceId) => {
  const data = await MediaApi.getMediaInfo({ resourceId });
  return MediaServicesMap.mapMediaInfoFromApi(data);
};

const resolveMediaUrl = (value: string): string => {
  try {
    return new URL(value, buildApiUrl('/')).toString();
  } catch (cause) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.MEDIA_PLAYBACK_INVALID,
      source: 'client',
      cause,
    });
  }
};

const getVideoPlayback: IMediaService['getVideoPlayback'] = async (resourceId) => {
  const data = await MediaApi.getPlayback({ resourceId });
  if (data.resourceType !== 'VIDEO' || !data.manifestUrl) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.MEDIA_PLAYBACK_INVALID,
      source: 'client',
      meta: { resourceId, resourceType: data.resourceType },
    });
  }
  return {
    resourceId: data.resourceId,
    mediaId: data.mediaId,
    manifestUrl: resolveMediaUrl(data.manifestUrl),
    coverUrl: data.coverUrl ? resolveMediaUrl(data.coverUrl) : undefined,
    durationMs: normalizeNonNegativeNumber(data.durationMs),
    width: data.width ?? undefined,
    height: data.height ?? undefined,
  };
};

const getOriginalDownloadUrl: IMediaService['getOriginalDownloadUrl'] = (resourceId) =>
  buildApiUrl(`/media/download?resourceId=${encodeURIComponent(resourceId)}`);

const getResourceAccessInfo: IMediaService['getResourceAccessInfo'] = async (resourceId) => {
  const data = await MediaApi.getMediaInfo({ resourceId });
  return data.resourceInfo;
};

export const createMediaServices = (): IMediaService => ({
  uploadVideo,
  listPendingMedia,
  syncMediaStatus,
  retryMediaProcess,
  cancelMediaProcess,
  getMediaInfo,
  getVideoPlayback,
  getOriginalDownloadUrl,
  getResourceAccessInfo,
});

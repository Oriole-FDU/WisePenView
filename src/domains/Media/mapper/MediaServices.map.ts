import { ResourceServicesMap } from '@/domains/Resource';
import { normalizeNonNegativeNumber } from '@/utils/normalize/normalizeNumber';

import type {
  GetMediaInfoApiResponse,
  MediaProcessStatusApi,
  MediaResponseApi,
  UploadMediaApiRequest,
} from '../apis/MediaApi.schema';
import type {
  MediaInfo,
  MediaProcessStatus,
  MediaUploadMeta,
  PendingMediaItem,
  VideoAllowedExtension,
} from '../service/index.type';

interface UploadMediaRequestParams {
  filename: string;
  extension: VideoAllowedExtension;
  md5: string;
  expectedSize: number;
  pathTagId: string;
}

const mapUploadMediaToApi = ({
  filename,
  extension,
  md5,
  expectedSize,
  pathTagId,
}: UploadMediaRequestParams): UploadMediaApiRequest => ({
  filename,
  extension,
  md5,
  expectedSize,
  mountTargetTagId: pathTagId,
});

const mapMediaProcessStatusFromApi = (data: MediaProcessStatusApi): MediaProcessStatus => ({
  status: data.status,
  errorMessage: data.errorMessage ?? undefined,
});

const mapMediaUploadMetaFromApi = (data: MediaResponseApi['uploadMeta']): MediaUploadMeta => ({
  resourceType: data.resourceType,
  originalFilename: data.originalFilename,
  sourceExtension: data.sourceExtension,
  size: normalizeNonNegativeNumber(data.size) ?? 0,
  uploaderId: data.uploaderId,
  mountTargetTagId: data.mountTargetTagId ?? undefined,
});

const mapPendingMediaItemFromApi = (data: MediaResponseApi): PendingMediaItem => ({
  mediaId: data.mediaId,
  uploadMeta: mapMediaUploadMetaFromApi(data.uploadMeta),
  mediaStatus: mapMediaProcessStatusFromApi(data.mediaStatus),
});

const mapMediaInfoFromApi = (data: GetMediaInfoApiResponse): MediaInfo => ({
  resourceInfo: ResourceServicesMap.mapResourceItemFromApi(data.resourceInfo),
  mediaId: data.mediaInfo.mediaId,
  uploadMeta: mapMediaUploadMetaFromApi(data.mediaInfo.uploadMeta),
  mediaStatus: mapMediaProcessStatusFromApi(data.mediaInfo.mediaStatus),
});

export const MediaServicesMap = {
  mapUploadMediaToApi,
  mapMediaProcessStatusFromApi,
  mapPendingMediaItemFromApi,
  mapMediaInfoFromApi,
};

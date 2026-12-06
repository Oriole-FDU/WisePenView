import type { ResourceItem, ResourceItemApi } from '@/domains/Resource';

import type { MediaProcessStatusValue } from '../enum';

/** 小写视频扩展名，不含点；与媒体服务白名单一致 */
export const VIDEO_ALLOWED_EXTENSIONS = ['mp4', 'mov', 'webm', 'm4v'] as const;

export type VideoAllowedExtension = (typeof VIDEO_ALLOWED_EXTENSIONS)[number];

export interface MediaUploadMeta {
  resourceType: string;
  originalFilename: string;
  sourceExtension: string;
  size: number;
  uploaderId: string;
  mountTargetTagId?: string;
}

export interface MediaProcessStatus {
  status: MediaProcessStatusValue;
  errorMessage?: string;
}

export interface PendingMediaItem {
  mediaId: string;
  uploadMeta: MediaUploadMeta;
  mediaStatus: MediaProcessStatus;
}

export interface MediaInfo {
  resourceInfo: ResourceItem;
  mediaId: string;
  uploadMeta: MediaUploadMeta;
  mediaStatus: MediaProcessStatus;
}

export interface VideoPlaybackInfo {
  resourceId: string;
  mediaId: string;
  manifestUrl: string;
  coverUrl?: string;
  durationMs?: number;
  width?: number;
  height?: number;
}

export interface UploadVideoInitializedPayload {
  mediaId: string;
  flashUploaded: boolean;
}

export interface UploadVideoParams {
  file: File;
  /** 上传完成后资源挂载的目标路径标签 */
  pathTagId: string;
  onUploadInitialized?: (payload: UploadVideoInitializedPayload) => void;
  /** 直传 OSS 进度 0–100（秒传时不触发） */
  onUploadProgress?: (percent: number) => void;
}

export interface IMediaService {
  uploadVideo(params: UploadVideoParams): Promise<string>;
  listPendingMedia(): Promise<PendingMediaItem[]>;
  syncMediaStatus(mediaId: string): Promise<MediaProcessStatus>;
  retryMediaProcess(mediaId: string): Promise<void>;
  cancelMediaProcess(mediaId: string): Promise<void>;
  getMediaInfo(resourceId: string): Promise<MediaInfo>;
  getVideoPlayback(resourceId: string): Promise<VideoPlaybackInfo>;
  getOriginalDownloadUrl(resourceId: string): string;
  /** 返回权限聚合所需的资源摘要，不构造权限概览 */
  getResourceAccessInfo(resourceId: string): Promise<ResourceItemApi>;
}

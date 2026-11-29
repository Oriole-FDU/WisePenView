import { mockResponse } from '@/domains/_shared/mock/response';
import { addMockResource, getMockResource } from '@/domains/Resource/mock/resourceStore';

import type { MediaApi as MediaApiContract } from '../apis/MediaApi';

export const MediaApi: typeof MediaApiContract = {
  uploadMedia: async ({ filename, extension, expectedSize, mountTargetTagId }) => {
    const mediaId = addMockResource(filename, 'VIDEO', mountTargetTagId);
    getMockResource(mediaId).size = String(expectedSize);
    return {
      mediaId,
      objectKey: `mock/${mediaId}.${extension}`,
      putUrl: null,
      callbackHeader: null,
      flashUploaded: true,
    };
  },
  listPendingMedia: async () => [],
  syncMediaStatus: async () => ({ status: 'READY', errorMessage: null }),
  retryMediaProcess: async () => null,
  cancelMediaProcess: async () => null,
  getMediaInfo: async ({ resourceId }) => {
    const resourceInfo = getMockResource(resourceId);
    return mockResponse({
      resourceInfo,
      mediaInfo: {
        mediaId: resourceId,
        uploadMeta: {
          resourceType: resourceInfo.resourceType,
          originalFilename: resourceInfo.resourceName,
          sourceExtension: 'mp4',
          size: String(resourceInfo.size ?? 0),
          uploaderId: resourceInfo.ownerId,
          mountTargetTagId: resourceInfo.tagBinds?.[0]?.primaryTagId ?? null,
        },
        mediaStatus: { status: 'READY', errorMessage: null },
      },
    });
  },
  getPlayback: async ({ resourceId }) =>
    mockResponse({
      resourceId,
      mediaId: resourceId,
      resourceType: 'VIDEO',
      coverUrl: null,
      manifestUrl: `/media/getVideoPlaybackManifest?resourceId=${encodeURIComponent(resourceId)}`,
      playbackUrl: null,
      durationMs: null,
      width: null,
      height: null,
    }),
};

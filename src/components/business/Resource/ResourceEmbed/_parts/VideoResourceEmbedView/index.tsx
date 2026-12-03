import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Spin } from '@/components/base/Feedback';
import VideoPlayer from '@/components/base/VideoPlayer';
import { useMediaService } from '@/domains';
import { MEDIA_PROCESS } from '@/domains/Media';
import { useApi } from '@/hooks/useApi';
import { useOpenResource } from '@/hooks/useOpenResource';
import { parseErrorMessage } from '@/utils/error';

import styles from '../../_common/style.module.scss';
import ResourceEmbedFallback from '../ResourceEmbedFallback';
import ResourceEmbedHeader from '../ResourceEmbedHeader';
import type { VideoResourceEmbedViewProps } from './index.type';

function normalizeResourceType(resourceType: string | undefined): string | undefined {
  return resourceType?.trim().toUpperCase() || undefined;
}

export default function VideoResourceEmbedView({
  resourceId,
  resourceType,
  fallbackHref,
  collapsed,
  noteReadOnly,
  onCollapsedChange,
}: VideoResourceEmbedViewProps) {
  const { t } = useTranslation('note');
  const mediaService = useMediaService();
  const openResource = useOpenResource();
  const [playerError, setPlayerError] = useState<unknown>();
  const {
    data: mediaInfo,
    error: mediaError,
    loading: mediaLoading,
    refresh: refreshMedia,
  } = useApi(() => mediaService.getMediaInfo(resourceId), {
    refreshDeps: [mediaService, resourceId],
    showErrorToast: false,
  });
  const mediaReady = mediaInfo?.mediaStatus.status === MEDIA_PROCESS.READY;
  const shouldLoadPlayback = !collapsed && mediaReady;
  const {
    data: playback,
    error: playbackError,
    loading: playbackLoading,
    refresh: refreshPlayback,
  } = useApi(() => mediaService.getVideoPlayback(resourceId), {
    ready: shouldLoadPlayback,
    refreshDeps: [mediaService, resourceId, shouldLoadPlayback],
    showErrorToast: false,
  });
  const error = mediaError ?? playbackError ?? playerError;

  if (mediaLoading && !mediaInfo) {
    return (
      <div className={styles.root} contentEditable={false}>
        <div className={styles.loading} aria-busy="true">
          <Spin />
        </div>
      </div>
    );
  }

  if (error || !mediaInfo) {
    const handleRetry = () => {
      setPlayerError(undefined);
      refreshMedia();
      if (shouldLoadPlayback) refreshPlayback();
    };
    return (
      <ResourceEmbedFallback
        resourceId={resourceId}
        resourceType={resourceType}
        fallbackHref={fallbackHref}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
        onRetry={handleRetry}
      />
    );
  }

  const resourceInfo = mediaInfo.resourceInfo;
  const responseResourceType = normalizeResourceType(resourceInfo.resourceType);
  if (responseResourceType && responseResourceType !== resourceType) {
    return (
      <ResourceEmbedFallback
        resourceId={resourceId}
        resourceType={resourceType}
        fallbackHref={fallbackHref}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
      />
    );
  }
  const handleCollapsedChange = (nextCollapsed: boolean) => {
    setPlayerError(undefined);
    onCollapsedChange(nextCollapsed);
  };

  let previewBody;
  if (!mediaReady) {
    previewBody = (
      <div className={styles.stateBody}>
        <p className={styles.previewText}>{t('resourceEmbed.videoProcessing')}</p>
      </div>
    );
  } else if (playbackLoading && !playback) {
    previewBody = (
      <div className={styles.loading} aria-busy="true">
        <Spin />
      </div>
    );
  } else if (playback) {
    previewBody = (
      <div className={styles.videoPreview}>
        <VideoPlayer
          key={playback.manifestUrl}
          sourceUrl={playback.manifestUrl}
          posterUrl={playback.coverUrl}
          label={t('resourceEmbed.videoPlayerLabel', { name: resourceInfo.resourceName })}
          onError={setPlayerError}
        />
      </div>
    );
  } else {
    previewBody = (
      <div className={styles.stateBody}>
        <p className={styles.previewText}>
          {error ? parseErrorMessage(error) : t('resourceEmbed.previewFailed')}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.root} contentEditable={false} data-collapsed={collapsed}>
      <ResourceEmbedHeader
        resourceName={resourceInfo.resourceName}
        resourceType={resourceInfo.resourceType ?? resourceType}
        resourceIconType={resourceInfo.resourceIconType}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={handleCollapsedChange}
        onOpen={() =>
          openResource({
            resourceId,
            resourceType,
            resourceName: resourceInfo.resourceName,
          })
        }
      />
      {collapsed ? null : <div className={styles.previewBody}>{previewBody}</div>}
    </div>
  );
}

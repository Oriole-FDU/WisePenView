import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ResultState, Spin } from '@/components/base/Feedback';
import VideoPlayer from '@/components/base/VideoPlayer';
import { useEditorSurface } from '@/components/editors/_context';
import EditorPresentationBinding from '@/components/editors/_runtime/EditorPresentationBinding';
import { useEditorRuntime } from '@/components/editors/_runtime/useEditorRuntime';
import type { EditorPresentation } from '@/components/editors/editor.type';
import { useMediaService, useResourceInteractionService } from '@/domains';
import { RESOURCE_ACTION, resourceActionsInclude } from '@/domains/_shared/access';
import { MEDIA_PROCESS } from '@/domains/Media';
import { RESOURCE_KIND } from '@/domains/Resource';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage, reportError } from '@/utils/error';

import styles from './style.module.scss';

export default function VideoWorkspace() {
  const { t } = useTranslation('workspace');
  const { target } = useEditorSurface();
  const { resourceId } = target;
  const mediaService = useMediaService();
  const interactionService = useResourceInteractionService();
  const [playerError, setPlayerError] = useState<unknown>();

  const {
    data: mediaInfo,
    error: infoError,
    loading: infoLoading,
    refresh: refreshInfo,
  } = useApi(() => mediaService.getMediaInfo(resourceId), {
    ready: Boolean(resourceId),
    refreshDeps: [resourceId],
  });
  const mediaReady = mediaInfo?.mediaStatus.status === MEDIA_PROCESS.READY;
  const {
    data: playback,
    error: playbackError,
    loading: playbackLoading,
    refresh: refreshPlayback,
  } = useApi(() => mediaService.getVideoPlayback(resourceId), {
    ready: Boolean(resourceId && mediaReady),
    refreshDeps: [resourceId, mediaReady],
  });
  useApi(() => interactionService.recordResourceRead(resourceId), {
    ready: Boolean(resourceId && mediaReady),
    refreshDeps: [resourceId, mediaReady],
  });

  const resourceInfo = mediaInfo?.resourceInfo;
  const resourceName = resourceInfo?.resourceName ?? target.resourceName ?? t('video.fallbackName');
  const loading = (infoLoading && !mediaInfo) || (mediaReady && playbackLoading && !playback);
  const error = infoError ?? playbackError ?? playerError;

  useEditorRuntime({
    openedResource: { ...target, resourceName },
    loading,
    error,
    readOnly: true,
    hasUnsavedChanges: false,
    pendingWork: false,
    warnBeforeUnload: false,
  });

  const handleDownload = () => {
    window.open(mediaService.getOriginalDownloadUrl(resourceId), '_blank', 'noopener,noreferrer');
  };
  const handlePlayerError = (nextError: unknown) => {
    reportError(nextError, { toast: 'silence' });
    setPlayerError(nextError);
  };
  const handleRetryPlayback = () => {
    setPlayerError(undefined);
    refreshPlayback();
  };
  const refreshResource = () => {
    refreshInfo();
    if (mediaReady) refreshPlayback();
  };
  const canDownload = resourceActionsInclude(
    resourceInfo?.currentActions,
    RESOURCE_ACTION.DOWNLOAD_ORIGINAL
  );
  const presentation: EditorPresentation = {
    className: styles.container,
    header: {
      resource: {
        resourceId,
        resourceName,
        resourceType: resourceInfo?.resourceType ?? target.resourceType,
        resourceIconType: 'video',
        resourceInfo,
        currentActions: resourceInfo?.currentActions,
        permissionResourceType: RESOURCE_KIND.VIDEO,
        ownerId: resourceInfo?.ownerId,
        onPermissionSuccess: refreshResource,
        onResourceChanged: refreshResource,
        moreMenu: canDownload
          ? {
              download: {
                label: t('video.downloadOriginal'),
                onAction: handleDownload,
              },
            }
          : undefined,
      },
    },
    sidePanel: resourceInfo
      ? {
          resource: resourceInfo,
          onResourceChanged: refreshResource,
        }
      : undefined,
  };

  let body;
  if (infoError) {
    body = (
      <ResultState
        status="warning"
        title={t('video.cannotOpen')}
        subTitle={parseErrorMessage(infoError)}
        extra={
          <AppButton variant="secondary" onPress={refreshInfo}>
            {t('video.retry')}
          </AppButton>
        }
      />
    );
  } else if (infoLoading && !mediaInfo) {
    body = (
      <div className={styles.loading} aria-busy="true" aria-live="polite">
        <Spin size="large" />
        <span>{t('video.loading')}</span>
      </div>
    );
  } else if (!mediaInfo) {
    body = <ResultState status="warning" title={t('video.emptyInfo')} />;
  } else if (!mediaReady) {
    const failed =
      mediaInfo.mediaStatus.status === MEDIA_PROCESS.FAILED ||
      mediaInfo.mediaStatus.status === MEDIA_PROCESS.TRANSFER_TIMEOUT ||
      mediaInfo.mediaStatus.status === MEDIA_PROCESS.REGISTERING_RES_TIMEOUT;
    body = (
      <ResultState
        status={failed ? 'warning' : 'info'}
        title={failed ? t('video.processingFailed') : t('video.processing')}
        subTitle={mediaInfo.mediaStatus.errorMessage}
        extra={
          <AppButton variant="secondary" onPress={refreshInfo}>
            {t('video.refresh')}
          </AppButton>
        }
      />
    );
  } else if (playbackError || playerError) {
    body = (
      <ResultState
        status="warning"
        title={t('video.playbackFailed')}
        subTitle={parseErrorMessage(playbackError ?? playerError)}
        extra={
          <AppButton variant="secondary" onPress={handleRetryPlayback}>
            {t('video.retry')}
          </AppButton>
        }
      />
    );
  } else if (playbackLoading || !playback) {
    body = (
      <div className={styles.loading} aria-busy="true" aria-live="polite">
        <Spin size="large" />
        <span>{t('video.loadingPlayback')}</span>
      </div>
    );
  } else {
    body = (
      <VideoPlayer
        key={playback.manifestUrl}
        sourceUrl={playback.manifestUrl}
        posterUrl={playback.coverUrl}
        label={t('video.playerLabel', { name: resourceName })}
        onError={handlePlayerError}
      />
    );
  }

  return (
    <>
      <EditorPresentationBinding {...presentation} />
      <div className={styles.content}>
        <div className={styles.stage}>{body}</div>
      </div>
    </>
  );
}

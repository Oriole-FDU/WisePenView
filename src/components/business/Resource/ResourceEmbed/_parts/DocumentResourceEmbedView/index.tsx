import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { Spin } from '@/components/base/Feedback';
import PdfViewer from '@/components/base/PdfViewer';
import { publicAppConfig } from '@/config/runtimeConfig';
import { useDocumentService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { useOpenResource } from '@/hooks/useOpenResource';

import styles from '../../_common/style.module.scss';
import ResourceEmbedFallback from '../ResourceEmbedFallback';
import ResourceEmbedHeader from '../ResourceEmbedHeader';
import type { DocumentResourceEmbedViewProps } from './index.type';

function normalizeResourceType(resourceType: string | undefined): string | undefined {
  return resourceType?.trim().toUpperCase() || undefined;
}

const EMBED_PDF_VIEWER_CONFIG = {
  zoom: {
    defaultZoomLevel: 'fit-width',
  },
};

export default function DocumentResourceEmbedView({
  resourceId,
  resourceType,
  fallbackHref,
  collapsed,
  noteReadOnly,
  onCollapsedChange,
}: DocumentResourceEmbedViewProps) {
  const { t } = useTranslation('note');
  const documentService = useDocumentService();
  const openResource = useOpenResource();
  const {
    data: documentInfo,
    error,
    loading,
    refresh,
  } = useApi(() => documentService.getDocInfo(resourceId), {
    refreshDeps: [documentService, resourceId],
    showErrorToast: false,
  });
  const [viewerError, setViewerError] = useState<unknown>();

  if (error) {
    return (
      <ResourceEmbedFallback
        resourceId={resourceId}
        resourceType={resourceType}
        fallbackHref={fallbackHref}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
        onRetry={refresh}
      />
    );
  }

  if (loading && !documentInfo) {
    return (
      <div className={styles.root} contentEditable={false}>
        <div className={styles.loading} aria-busy="true">
          <Spin />
        </div>
      </div>
    );
  }

  if (!documentInfo) {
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

  const resourceInfo = documentInfo.resourceInfo;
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
  const previewFailed = Boolean(viewerError);
  const handleCollapsedChange = (nextCollapsed: boolean) => {
    setViewerError(undefined);
    onCollapsedChange(nextCollapsed);
  };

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
      {collapsed ? null : (
        <div className={styles.previewBody}>
          {previewFailed ? (
            <div className={styles.stateBody}>
              <p className={styles.previewText}>{t('resourceEmbed.previewFailed')}</p>
              <AppButton size="sm" variant="secondary" onPress={() => setViewerError(undefined)}>
                {t('workspace.retry')}
              </AppButton>
            </div>
          ) : (
            <PdfViewer
              key={`${resourceId}:expanded`}
              className={styles.documentPreview}
              config={EMBED_PDF_VIEWER_CONFIG}
              resourceId={resourceId}
              sourceUrl={documentInfo.previewUrl}
              useMock={publicAppConfig.mode === 'mock'}
              onLoadError={setViewerError}
            />
          )}
        </div>
      )}
    </div>
  );
}

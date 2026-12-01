import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { resolveResourceEmbedViewKind } from '@/components/business/Resource/resourceEmbedCapabilities';
import { useOpenResource } from '@/hooks/useOpenResource';

import styles from '../../_common/style.module.scss';
import ResourceEmbedHeader from '../ResourceEmbedHeader';
import type { ResourceEmbedFallbackProps } from './index.type';

export default function ResourceEmbedFallback({
  resourceId,
  resourceType,
  fallbackHref,
  collapsed,
  noteReadOnly,
  onCollapsedChange,
  onRetry,
}: ResourceEmbedFallbackProps) {
  const { t } = useTranslation('note');
  const openResource = useOpenResource();
  const handleOpen = () => {
    if (resolveResourceEmbedViewKind(resourceType)) {
      openResource({ resourceId, resourceType });
      return;
    }
    window.location.href = fallbackHref;
  };

  return (
    <div className={styles.root} contentEditable={false} data-collapsed={collapsed}>
      <ResourceEmbedHeader
        resourceName={t('resourceEmbed.fallbackName')}
        resourceType={resourceType || t('resourceEmbed.unknownType')}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
        onOpen={handleOpen}
      />
      {collapsed ? null : (
        <div className={styles.stateBody}>
          <p className={styles.previewText}>{t('resourceEmbed.unsupportedDescription')}</p>
          <a
            className={styles.fallbackLink}
            href={fallbackHref}
            onClick={(event) => {
              event.preventDefault();
              handleOpen();
            }}
          >
            {fallbackHref}
          </a>
          {onRetry ? (
            <AppButton size="sm" variant="secondary" onPress={onRetry}>
              {t('workspace.retry')}
            </AppButton>
          ) : null}
        </div>
      )}
    </div>
  );
}

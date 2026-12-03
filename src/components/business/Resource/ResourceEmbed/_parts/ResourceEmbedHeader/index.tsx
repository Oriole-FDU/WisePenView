import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import AppIconButton from '@/components/base/Button/AppIconButton';
import EntryIcon from '@/components/business/Icons/EntryIcon';

import styles from '../../_common/style.module.scss';
import type { ResourceEmbedHeaderProps } from './index.type';

export default function ResourceEmbedHeader({
  resourceName,
  resourceType,
  resourceIconType,
  collapsed,
  noteReadOnly,
  onCollapsedChange,
  onOpen,
}: ResourceEmbedHeaderProps) {
  const { t } = useTranslation('note');
  const CollapseIcon = collapsed ? ChevronDown : ChevronUp;

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.headerMain}
        aria-label={`${resourceName} - ${t('resourceEmbed.open')}`}
        onClick={onOpen}
      >
        <span className={styles.icon} aria-hidden="true">
          <EntryIcon
            entryType="resource"
            resourceType={resourceType}
            resourceIconType={resourceIconType}
            size={18}
          />
        </span>
        <span className={styles.titleGroup}>
          <span className={styles.title}>{resourceName}</span>
          <ArrowUpRight className={styles.openIcon} size={14} aria-hidden="true" />
        </span>
      </button>
      {noteReadOnly ? null : (
        <div className={styles.actions}>
          <AppIconButton
            icon={<CollapseIcon size={16} aria-hidden="true" />}
            label={t(collapsed ? 'resourceEmbed.expand' : 'resourceEmbed.collapse')}
            size="sm"
            onClick={() => onCollapsedChange(!collapsed)}
          />
        </div>
      )}
    </header>
  );
}

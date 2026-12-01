import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import AppModal from '@/components/base/AppModal';
import { AppButton } from '@/components/base/Button';
import DriveNavigator from '@/components/business/Drive/DriveNavigator';
import { RESOURCE_EMBED_SUPPORTED_RESOURCE_TYPES } from '@/components/business/Resource/resourceEmbedCapabilities';
import type { DriveResourceNode } from '@/domains/Drive';

import type { ResourceEmbedPickerModalProps } from './index.type';
import styles from './style.module.scss';

/** Note 编辑器共享的资源选择 modal。 */
const SUPPORTED_RESOURCE_TYPE_SET = new Set<string>(RESOURCE_EMBED_SUPPORTED_RESOURCE_TYPES);

export default function ResourceEmbedPickerModal({
  onOpenChange,
  onConfirm,
}: ResourceEmbedPickerModalProps) {
  const { t } = useTranslation(['note', 'common']);
  const [selected, setSelected] = useState<DriveResourceNode>();

  const handleOpenChange = (open: boolean) => {
    if (!open) onOpenChange(false);
  };

  const handleConfirm = () => {
    if (!selected) return;
    onConfirm(selected);
  };

  return (
    <AppModal
      isOpen
      onOpenChange={handleOpenChange}
      title={t('resourceEmbed.pickerTitle')}
      description={t('resourceEmbed.pickerDescription')}
      size="md"
      actions={
        <>
          <AppButton variant="secondary" onPress={() => onOpenChange(false)}>
            {t('actions.cancel', { ns: 'common' })}
          </AppButton>
          <AppButton variant="primary" isDisabled={!selected} onPress={handleConfirm}>
            {t('actions.confirm', { ns: 'common' })}
          </AppButton>
        </>
      }
    >
      <div className={styles.wrapper}>
        <p className={styles.hint}>{t('resourceEmbed.pickerHint')}</p>
        <div className={styles.treeWrap}>
          <DriveNavigator
            scopeMode="all"
            renderableTypes={['root', 'folder', 'resource', 'link']}
            selectableTypes={['resource', 'link']}
            isNodeSelectable={(node) =>
              (node.type === 'resource' || node.type === 'link') &&
              SUPPORTED_RESOURCE_TYPE_SET.has(node.resourceType?.trim().toUpperCase() ?? '')
            }
            emptyText={t('resourceEmbed.pickerEmpty')}
            onNodeChange={(nodes) => {
              const node = nodes[0];
              setSelected(node?.type === 'resource' || node?.type === 'link' ? node : undefined);
            }}
          />
        </div>
      </div>
    </AppModal>
  );
}

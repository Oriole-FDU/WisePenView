import { useTranslation } from 'react-i18next';

import AppModal from '@/components/base/AppModal';
import { AppButton } from '@/components/base/Button';
import type { DriveSelectionItem } from '@/components/business/Drive/_common/driveComponentModel';
import DriveNavigator from '@/components/business/Drive/DriveNavigator';
import { useApi } from '@/hooks/useApi';
import { usePickerSelection } from '@/hooks/usePickerSelection';

import type { CourseResourcePickerModalProps } from './index.type';
import styles from './style.module.scss';

function CourseResourcePickerModal({
  isOpen,
  targetName,
  onOpenChange,
  onMount,
}: CourseResourcePickerModalProps) {
  const { t } = useTranslation('course');
  const selection = usePickerSelection<string[]>({
    initialValue: [],
    getCount: (value) => value.length,
  });

  const close = () => {
    selection.clear();
    onOpenChange(false);
  };

  const { loading, run: mountResources } = useApi(() => onMount(selection.value), {
    manual: true,
    onSuccess: selection.clear,
  });

  const handleSelectionChange = (items: DriveSelectionItem[]) => {
    selection.setValue(
      items
        .filter((item) => item.kind === 'resource' || item.kind === 'link')
        .map((item) => item.resourceId)
        .filter((resourceId): resourceId is string => Boolean(resourceId))
    );
  };

  return (
    <AppModal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !loading) close();
      }}
      title={t('editor.outline.cloudPickerTitle')}
      description={t('editor.outline.cloudPickerDescription', { name: targetName })}
      size="md"
      isDismissable={!loading}
      actions={
        <>
          <AppButton variant="secondary" isDisabled={loading} onPress={close}>
            {t('editor.actions.cancel')}
          </AppButton>
          <AppButton
            variant="primary"
            isDisabled={loading || !selection.canConfirm}
            onPress={mountResources}
          >
            {t('editor.outline.mountSelected', { count: selection.count })}
          </AppButton>
        </>
      }
    >
      <div className={styles.resourcePickerBody}>
        <DriveNavigator
          scope={{ type: 'personal' }}
          selectableTypes={['resource', 'link']}
          multiple
          disabled={loading}
          onChange={handleSelectionChange}
        />
      </div>
    </AppModal>
  );
}

export default CourseResourcePickerModal;

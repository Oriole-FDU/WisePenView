import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { Spin } from '@/components/base/Feedback';
import { parseErrorMessage } from '@/utils/error';

import type { CourseOutlineStateProps } from './index.type';
import styles from './style.module.scss';

export default function CourseOutlineState({
  loading,
  error,
  linkFailed,
  status,
  hasChapters,
  hasSelection,
  onRetry,
}: CourseOutlineStateProps) {
  const { t } = useTranslation('course');
  if (loading)
    return (
      <div className={styles.state} role="status">
        <Spin />
        <span>{t('outlineView.loading')}</span>
      </div>
    );
  if (error || linkFailed)
    return (
      <div className={styles.state} role="alert">
        <p>{error ? parseErrorMessage(error) : t('outlineView.noteFailed')}</p>
        <AppButton variant="secondary" onPress={onRetry}>
          {t('common.retry')}
        </AppButton>
      </div>
    );
  return (
    <div className={styles.state}>
      <p>
        {status === 'unconfigured'
          ? t('outlineView.unconfigured')
          : status === 'missing'
            ? t('outlineView.missing')
            : !hasChapters
              ? t('outlineView.noChapters')
              : hasSelection
                ? t('outlineView.selectNote')
                : t('outlineView.notFound')}
      </p>
      {!hasSelection && hasChapters ? (
        <AppButton variant="secondary" onPress={onRetry}>
          {t('outlineView.refresh')}
        </AppButton>
      ) : null}
    </div>
  );
}

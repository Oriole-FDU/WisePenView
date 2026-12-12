import { useTranslation } from 'react-i18next';

import AppModal from '@/components/base/AppModal';
import { AppButton } from '@/components/base/Button';
import { ErrorState, LoadingState } from '@/components/base/Feedback';
import { useAdminService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import { formatTimestampToDateTime } from '@/utils/format/formatTime';

import type { FeedbackDetailProps } from './index.type';
import styles from './style.module.scss';

export default function FeedbackDetail({ feedbackId, onClose }: FeedbackDetailProps) {
  const { t } = useTranslation(['admin', 'common', 'shell']);
  const service = useAdminService();
  const { data, loading, error, refresh } = useApi(() => service.getFeedback(feedbackId), {
    showErrorToast: false,
  });
  const dash = t('placeholder.dash', { ns: 'common' });
  return (
    <AppModal
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('feedback.detail')}
      size="md"
      actions={
        <AppButton variant="secondary" onPress={onClose}>
          {t('actions.close', { ns: 'common' })}
        </AppButton>
      }
    >
      {loading && <LoadingState />}
      {!loading && error && (
        <ErrorState
          title={t('feedback.loadError')}
          description={parseErrorMessage(error)}
          action={<AppButton onPress={refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>}
        />
      )}
      {!loading && !error && data && (
        <dl className={styles.details}>
          <dt>{t('feedback.id')}</dt>
          <dd>{data.id}</dd>
          <dt>{t('feedback.user')}</dt>
          <dd>{data.userId ?? dash}</dd>
          <dt>{t('feedback.type')}</dt>
          <dd>
            {data.types.map((type) => t(`feedback.type.${type}`, { ns: 'shell' })).join(' / ') ||
              dash}
          </dd>
          <dt>{t('feedback.status')}</dt>
          <dd>{data.status ? t(`feedback.states.${data.status}`) : dash}</dd>
          <dt>{t('feedback.submitted')}</dt>
          <dd>{formatTimestampToDateTime(data.createTime) || dash}</dd>
          <dt>{t('feedback.updatedAt')}</dt>
          <dd>{formatTimestampToDateTime(data.updateTime) || dash}</dd>
          <dt>{t('feedback.contact')}</dt>
          <dd>{data.contact || dash}</dd>
          <dt>{t('feedback.content')}</dt>
          <dd>{data.content || dash}</dd>
          {data.imageUrl && /^https?:\/\//i.test(data.imageUrl) && (
            <>
              <dt>{t('feedback.attachment')}</dt>
              <dd>
                <a href={data.imageUrl} target="_blank" rel="noopener noreferrer">
                  <img
                    className={styles.image}
                    src={data.imageUrl}
                    alt={t('feedback.attachment')}
                    referrerPolicy="no-referrer"
                  />
                </a>
              </dd>
            </>
          )}
        </dl>
      )}
    </AppModal>
  );
}

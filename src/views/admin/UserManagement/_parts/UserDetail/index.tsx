import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState, Spin } from '@/components/base/Feedback';
import AppDisplayDialog from '@/components/business/AppDisplayDialog';
import { useAdminService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import { formatTimestampToDateTime } from '@/utils/format/formatTime';

import { useUserLabels } from '../../_common/useUserLabels';
import type { UserDetailProps } from './index.type';
import styles from './style.module.scss';

export default function UserDetail({ user, onClose, onEdit }: UserDetailProps) {
  const { t } = useTranslation(['admin', 'profile', 'common']);
  const service = useAdminService();
  const result = useApi(() => service.getUserInfo({ userId: user.id }), {
    refreshDeps: [service, user.id],
    showErrorToast: false,
  });
  const profile = result.data?.userProfile;
  const { roles, modes, sexes, degrees } = useUserLabels();
  const dash = t('placeholder.dash', { ns: 'common' });
  const account = [
    [t('users.id'), user.id],
    [t('users.username'), user.username],
    [t('form.field.realName.label', { ns: 'profile' }), user.realName],
    [t('form.field.nickname.label', { ns: 'profile' }), user.nickname],
    [t('users.identityType'), roles.find((item) => item.value === user.identityType)?.label],
    [t('users.status'), t(`users.state.${user.status}`)],
    [t('users.campusNo'), user.campusNo],
    [t('users.mobile'), user.mobile],
    [t('users.email'), user.email],
    [
      t('users.verificationMode'),
      [
        modes.find((item) => item.value === user.verificationMode)?.label ?? t('users.none'),
        user.verificationProviderCode,
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    [
      t('users.createdAt'),
      user.createTime !== undefined ? formatTimestampToDateTime(user.createTime) : undefined,
    ],
  ];
  const academic = profile
    ? [
        [
          t('form.field.sex.label', { ns: 'profile' }),
          sexes.find((item) => item.value === profile.sex)?.label,
        ],
        [
          t('form.field.degreeLevel.label', { ns: 'profile' }),
          degrees.find((item) => item.value === profile.degreeLevel)?.label,
        ],
        ...(
          [
            'university',
            'college',
            'major',
            'className',
            'enrollmentYear',
            'academicTitle',
          ] as const
        ).map((key) => [t(`form.field.${key}.label`, { ns: 'profile' }), profile[key]]),
      ]
    : [];
  const fields = (rows: (string | null | undefined)[][]) => (
    <dl className={styles.fields}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || dash}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <AppDisplayDialog
      isOpen
      size="lg"
      title={t('users.detail')}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      primaryAction={
        profile ? { label: t('users.profile'), onPress: () => onEdit(profile) } : undefined
      }
    >
      <h3>{t('users.basic')}</h3>
      {fields(account)}
      <h3>{t('users.academic')}</h3>
      {result.loading && <Spin />}
      {result.error && !result.loading && (
        <ErrorState
          title={t('users.loadError')}
          description={parseErrorMessage(result.error)}
          action={
            <AppButton onPress={result.refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
          }
        />
      )}
      {profile && fields(academic)}
    </AppDisplayDialog>
  );
}

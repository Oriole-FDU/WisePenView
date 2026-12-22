import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { Select } from '@/components/base/Input';
import ListBox from '@/components/base/ListBox';
import { useAdminService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import AdminPageHeader from '@/views/admin/_common/AdminPageHeader';

import styles from '../style.module.scss';
import ServiceConfigTable from './_parts/ServiceConfigTable';

export default function SystemSettings() {
  const { t } = useTranslation('admin');
  const admin = useAdminService();
  const directory = useApi(admin.listConfigServices, { showErrorToast: false });
  const [selected, select] = useState<string>();
  const services = directory.data ?? [];
  const service = selected && services.includes(selected) ? selected : services[0];
  return (
    <div className={styles.pageContainer}>
      <AdminPageHeader page="settings" />
      {directory.loading && <p role="status">{t('common:status.loading')}</p>}
      {directory.error && (
        <div role="alert">
          {parseErrorMessage(directory.error)}{' '}
          <AppButton variant="secondary" onPress={directory.refresh}>
            {t('common:actions.retry')}
          </AppButton>
        </div>
      )}
      {directory.loaded && !service && <p>{t('settings.noServices')}</p>}
      {directory.loaded && service && (
        <>
          <Select
            label={t('settings.service')}
            aria-label={t('settings.service')}
            value={service}
            onChange={(key) => {
              if (typeof key === 'string') select(key);
            }}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {services.map((id) => (
                  <ListBox.Item id={id} key={id} textValue={id}>
                    {id}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
          <ServiceConfigTable key={service} service={service} />
        </>
      )}
    </div>
  );
}

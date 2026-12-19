import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import { useAdminService } from '@/domains';
import type { BusinessConfig } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';

import ConfigEditor from './_parts/ConfigEditor';
import type { ServiceConfigTableProps } from './index.type';

export default function ServiceConfigTable({ service }: ServiceConfigTableProps) {
  const { t } = useTranslation('admin');
  const admin = useAdminService();
  const query = useApi(() => admin.getServiceConfigs(service), { showErrorToast: false });
  const [edit, setEdit] = useState<{ config: BusinessConfig; revision: string }>();
  const columns: DataTableColumn<BusinessConfig>[] = [
    {
      id: 'name',
      label: t('settings.item'),
      width: 'lg',
      isRowHeader: true,
      renderCell: (row) => (
        <DataTable.TextCell emphasis title={row.description}>
          {row.name}
        </DataTable.TextCell>
      ),
    },
    {
      id: 'exists',
      label: t('settings.status'),
      renderCell: (row) => t(row.exists ? 'settings.configured' : 'settings.missing'),
    },
    {
      id: 'restart',
      label: t('settings.restartColumn'),
      renderCell: (row) => t(row.restartRequired ? 'settings.yes' : 'settings.no'),
    },
    {
      id: 'action',
      label: t('settings.action'),
      renderCell: (row) => (
        <AppButton
          size="sm"
          variant="secondary"
          isDisabled={!query.loaded}
          onPress={() => {
            if (query.data) setEdit({ config: row, revision: query.data.revision });
          }}
        >
          {t(row.exists ? 'common:actions.edit' : 'settings.configure')}
        </AppButton>
      ),
    },
  ];
  return (
    <>
      {query.error && <p role="alert">{parseErrorMessage(query.error)}</p>}
      <DataTable
        ariaLabel={t('settings.items')}
        rowKey="code"
        items={query.error ? [] : (query.data?.configs ?? [])}
        columns={columns}
        loading={query.loading}
        title={t('settings.items')}
        emptyText={t('settings.noItems')}
        toolbar={
          <AppButton
            size="sm"
            variant="secondary"
            onPress={query.refresh}
            isDisabled={query.loading}
          >
            {t('common:actions.refresh')}
          </AppButton>
        }
      />
      {edit && (
        <ConfigEditor
          {...edit}
          onClose={(refresh) => {
            setEdit(undefined);
            if (refresh) query.refresh();
          }}
        />
      )}
    </>
  );
}

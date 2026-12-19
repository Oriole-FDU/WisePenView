import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState } from '@/components/base/Feedback';
import { SearchField } from '@/components/base/Input';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import TableRowActions from '@/components/base/Table/shared/TableRowActions';
import { useAdminService } from '@/domains';
import type { AdminUser, FetchAdminUserListRequest } from '@/domains/Admin';
import { IDENTITY, USER_STATUS } from '@/domains/User';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import AdminPageHeader from '@/views/admin/_common/AdminPageHeader';

import pageStyles from '../style.module.scss';
import UserSelect from './_common/UserSelect';
import { useUserLabels } from './_common/useUserLabels';
import UserDetail from './_parts/UserDetail';
import UserEditor from './_parts/UserEditor';
import type { EditTarget } from './_parts/UserEditor/index.type';
import styles from './style.module.scss';

const initial: FetchAdminUserListRequest = { page: 1, size: 20, keyword: '' };

export default function UserManagement() {
  const { t } = useTranslation(['admin', 'common', 'profile']);
  const service = useAdminService();
  const { roles, statuses } = useUserLabels();
  const [query, setQuery] = useState(initial);
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState<EditTarget | { kind: 'detail'; user: AdminUser }>();
  const list = useApi(() => service.fetchUserList(query), {
    refreshDeps: [service, query],
    showErrorToast: false,
    onSuccess: ({ totalPage }) => {
      const last = Math.max(1, totalPage);
      if (query.page > last) setQuery({ ...query, page: last });
    },
  });
  const filter = (patch: Partial<FetchAdminUserListRequest>) =>
    setQuery({ ...query, ...patch, page: 1 });
  const close = () => setTarget(undefined);
  const dash = t('placeholder.dash', { ns: 'common' });
  const columns: DataTableColumn<AdminUser>[] = [
    {
      id: 'username',
      label: t('users.username'),
      isRowHeader: true,
      align: 'start',
      width: 'fill',
      renderCell: (user) => <DataTable.TextCell>{user.username || user.id}</DataTable.TextCell>,
    },
    {
      id: 'realName',
      label: t('form.field.realName.label', { ns: 'profile' }),
      width: 'md',
      renderCell: (user) => <DataTable.TextCell>{user.realName || dash}</DataTable.TextCell>,
    },
    {
      id: 'campusNo',
      label: t('users.campusNo'),
      width: 'lg',
      renderCell: (user) => <DataTable.TextCell>{user.campusNo || dash}</DataTable.TextCell>,
    },
    {
      id: 'identity',
      label: t('users.identityType'),
      width: 'md',
      renderCell: (user) => roles.find((role) => role.value === user.identityType)?.label ?? dash,
    },
    {
      id: 'status',
      label: t('users.status'),
      width: 'md',
      renderCell: (user) => (
        <span className={styles.status} data-state={user.status}>
          {t(`users.state.${user.status}`)}
        </span>
      ),
    },
    {
      id: 'actions',
      label: t('actions.more', { ns: 'common' }),
      width: 'sm',
      renderCell: (user) => (
        <TableRowActions
          ariaLabel={t('actions.more', { ns: 'common' }) + ' · ' + user.username}
          actions={(['detail', 'account', 'reset'] as const).map((key) => ({
            key,
            label: t(`users.${key}`),
            disabled: list.loading,
            variant: key === 'reset' ? 'danger' : 'default',
          }))}
          onAction={(key) => {
            if (key === 'detail' || key === 'account' || key === 'reset')
              setTarget({ kind: key, user });
          }}
        />
      ),
    },
  ];
  return (
    <div className={pageStyles.pageContainer}>
      <AdminPageHeader page="users" />
      <div className={styles.tools}>
        <SearchField
          aria-label={t('users.search')}
          value={search}
          onChange={setSearch}
          onSubmit={(value) => filter({ keyword: value.trim() })}
          onClear={() => filter({ keyword: '' })}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={t('users.search')} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <UserSelect
          compact
          label={t('users.identityType')}
          value={query.identityType ?? 'all'}
          options={[{ value: 'all', label: t('users.allRoles') }, ...roles]}
          onChange={(value) =>
            filter({ identityType: IDENTITY.isValue(value) ? value : undefined })
          }
        />
        <UserSelect
          compact
          label={t('users.status')}
          value={query.status ?? 'all'}
          options={[{ value: 'all', label: t('users.allStates') }, ...statuses]}
          onChange={(value) => filter({ status: USER_STATUS.isValue(value) ? value : undefined })}
        />
        <AppButton variant="secondary" onPress={() => filter({ keyword: search.trim() })}>
          {t('actions.search', { ns: 'common' })}
        </AppButton>
        <AppButton
          variant="ghost"
          onPress={() => {
            setSearch('');
            setQuery({ ...initial, size: query.size });
          }}
        >
          {t('users.clear')}
        </AppButton>
        <AppButton variant="ghost" isDisabled={list.loading} onPress={list.refresh}>
          {t('actions.refresh', { ns: 'common' })}
        </AppButton>
        <AppButton className={styles.create} onPress={() => setTarget({ kind: 'create' })}>
          {t('users.create')}
        </AppButton>
      </div>
      {list.error && !list.loading ? (
        <ErrorState
          title={t('users.loadError')}
          description={parseErrorMessage(list.error)}
          action={
            <AppButton onPress={list.refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
          }
        />
      ) : (
        <DataTable
          ariaLabel={t('page.users.title')}
          items={list.data?.users ?? []}
          rowKey="id"
          columns={columns}
          loading={list.loading}
          refreshing={list.loading}
          virtualized={false}
          emptyText={t('users.empty')}
          pagination={{
            total: list.data?.total ?? 0,
            current: query.page,
            pageSize: query.size,
            onChange: (page) => setQuery({ ...query, page }),
            pageSizeControl: (
              <UserSelect
                compact
                label={t('announcement.pageSizeAria')}
                value={query.size}
                options={[10, 20, 50].map((value) => ({
                  value,
                  label: t('announcement.pageSize', { count: value }),
                }))}
                onChange={(size) => filter({ size })}
              />
            ),
          }}
        />
      )}
      {target?.kind === 'detail' ? (
        <UserDetail
          user={target.user}
          onClose={close}
          onEdit={(profile) => setTarget({ kind: 'profile', user: target.user, profile })}
        />
      ) : (
        target && (
          <UserEditor
            target={target}
            onClose={close}
            onSaved={(id) => {
              close();
              if (id) {
                setSearch(id);
                setQuery({ ...initial, size: query.size, keyword: id });
              } else list.refresh();
            }}
          />
        )
      )}
    </div>
  );
}

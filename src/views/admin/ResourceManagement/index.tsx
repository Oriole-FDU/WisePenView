import { useSize } from 'ahooks';
import { RefreshCw, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState } from '@/components/base/Feedback';
import { SearchField } from '@/components/base/Input';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import { useAdminService } from '@/domains';
import { type MarketQuery, type MarketResource, saleStates } from '@/domains/Admin';
import { SEARCH_SCOPE } from '@/domains/Resource';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import AdminPageHeader from '@/views/admin/_common/AdminPageHeader';

import pageStyles from '../style.module.scss';
import Picker from './_common/Picker';
import styles from './_common/style.module.scss';
import SaleDetail from './_parts/SaleDetail';

const initial: MarketQuery = { page: 1, size: 20, scope: 'ALL' };
export default function ResourceManagement() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const service = useAdminService();
  const panel = useRef<HTMLDivElement>(null);
  const width = useSize(panel)?.width;
  const compact = width !== undefined && width < 820;
  const [query, setQuery] = useState(initial);
  const [keyword, setKeyword] = useState('');
  const [group, setGroup] = useState('');
  const [selected, setSelected] = useState<MarketResource>();
  const list = useApi(() => service.searchMarketResources(query), {
    refreshDeps: [service, query],
    showErrorToast: false,
    onSuccess: ({ totalPage }) => {
      if (query.page > Math.max(1, totalPage)) setQuery({ ...query, page: Math.max(1, totalPage) });
    },
  });
  function search(patch: Partial<MarketQuery> = {}) {
    setQuery({
      ...query,
      keyword: keyword.trim() || undefined,
      marketGroupId: group.trim() || undefined,
      page: 1,
      ...patch,
    });
  }
  const columns: DataTableColumn<MarketResource>[] = [
    {
      id: 'name',
      label: t('market.name'),
      width: 'fill',
      align: 'start',
      isRowHeader: true,
      renderCell: (row) => (
        <AppButton variant="ghost" className={styles.name} onPress={() => setSelected(row)}>
          <DataTable.TextCell>{row.resourceName}</DataTable.TextCell>
          <small>
            {row.resourceType} · v{row.offerVersion}
          </small>
          {compact && (
            <span className={styles.badge} data-state={row.status}>
              {t(`market.state.${row.status}`)} · {row.marketGroupId}
            </span>
          )}
        </AppButton>
      ),
    },
    {
      id: 'status',
      label: t('market.status'),
      width: 'md',
      renderCell: (row) => (
        <span className={styles.badge} data-state={row.status}>
          {t(`market.state.${row.status}`)}
        </span>
      ),
    },
    {
      id: 'group',
      label: t('market.group'),
      width: 'md',
      renderCell: (row) => <DataTable.TextCell>{row.marketGroupId}</DataTable.TextCell>,
    },
    {
      id: 'owner',
      label: t('market.owner'),
      width: 'md',
      renderCell: (row) => <DataTable.TextCell>{row.ownerId}</DataTable.TextCell>,
    },
    {
      id: 'update',
      label: t('market.update'),
      width: 'lg',
      renderCell: (row) => new Date(row.updateTime).toLocaleString(i18n.language),
    },
    {
      id: 'open',
      label: t('market.action'),
      width: compact ? 'sm' : 'md',
      renderCell: (row) => (
        <AppButton
          size="sm"
          variant={row.status === 'PENDING_REVIEW' ? 'primary' : 'secondary'}
          aria-label={t('market.detail') + ' · ' + row.resourceName + ' · ' + row.marketGroupId}
          onPress={() => setSelected(row)}
        >
          {row.status === 'PENDING_REVIEW' ? t('market.review') : t('market.detail')}
        </AppButton>
      ),
    },
  ];
  return (
    <div ref={panel} className={pageStyles.pageContainer}>
      <AdminPageHeader page="resources" />
      <div className={styles.filters} role="group" aria-label={t('market.status')}>
        {(['ALL', ...saleStates] as const).map((status) => (
          <AppButton
            key={status}
            size="sm"
            aria-pressed={(query.status ?? 'ALL') === status}
            variant={(query.status ?? 'ALL') === status ? 'secondary' : 'ghost'}
            onPress={() => search({ status: status === 'ALL' ? undefined : status })}
          >
            {t(`market.state.${status}`)}
          </AppButton>
        ))}
      </div>
      <div className={styles.tools}>
        <SearchField
          aria-label={t('market.keyword')}
          value={keyword}
          onChange={setKeyword}
          onClear={() => search({ keyword: undefined })}
          onSubmit={(value) => search({ keyword: value.trim() || undefined })}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={t('market.keyword')} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <SearchField
          aria-label={t('market.group')}
          value={group}
          onChange={setGroup}
          onClear={() => search({ marketGroupId: undefined })}
          onSubmit={(value) => search({ marketGroupId: value.trim() || undefined })}
        >
          <SearchField.Group>
            <SearchField.Input placeholder={t('market.group')} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <Picker
          label={t('market.scopeLabel')}
          values={SEARCH_SCOPE.options.map((o) => o.value)}
          value={query.scope}
          describe={(s) => t(`market.scope.${s}`)}
          onChange={(scope) => search({ scope })}
        />
        <AppButton onPress={() => search()}>
          <Search size={16} />
          {t('actions.search', { ns: 'common' })}
        </AppButton>
        <AppButton
          variant="ghost"
          onPress={() => {
            setKeyword('');
            setGroup('');
            setQuery({ ...initial });
          }}
        >
          {t('market.reset')}
        </AppButton>
        <AppButton variant="ghost" isDisabled={list.loading} onPress={list.refresh}>
          <RefreshCw size={16} />
          {t('actions.refresh', { ns: 'common' })}
        </AppButton>
      </div>
      {list.error ? (
        <ErrorState
          title={t('market.failure')}
          description={parseErrorMessage(list.error)}
          action={
            <AppButton onPress={list.refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
          }
        />
      ) : (
        <DataTable
          ariaLabel={t('market.table')}
          className={compact ? styles.compact : styles.table}
          rowKey="key"
          columns={compact ? columns.filter((c) => c.id === 'name' || c.id === 'open') : columns}
          items={list.loading ? [] : (list.data?.list ?? [])}
          virtualized={false}
          loading={list.loading}
          emptyText={t('market.empty')}
          pagination={{
            current: query.page,
            pageSize: query.size,
            total: list.data?.total ?? 0,
            onChange: (page) => setQuery({ ...query, page }),
            pageSizeControl: (
              <Picker
                label={t('announcement.pageSizeAria')}
                values={['10', '20', '50']}
                value={String(query.size)}
                describe={(value) => t('announcement.pageSize', { count: Number(value) })}
                onChange={(value) => setQuery({ ...query, page: 1, size: Number(value) })}
              />
            ),
          }}
        />
      )}
      {selected && (
        <SaleDetail
          row={selected}
          onClose={() => {
            setSelected(undefined);
            list.refresh();
          }}
        />
      )}
    </div>
  );
}

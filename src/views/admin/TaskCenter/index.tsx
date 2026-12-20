import { useInterval } from 'ahooks';
import { Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState } from '@/components/base/Feedback';
import { SearchField } from '@/components/base/Input';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import { useAdminService } from '@/domains';
import { type BatchTask, type TaskQuery, taskStates, taskTypes } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import AdminPageHeader from '@/views/admin/_common/AdminPageHeader';

import pageStyles from '../style.module.scss';
import { active, date, validId } from './_common/model';
import Picker from './_common/Picker';
import styles from './_common/style.module.scss';
import TaskDetail from './_parts/TaskDetail';
import TaskEditor from './_parts/TaskEditor';

const initial: TaskQuery = { page: 1, size: 20 };
export default function TaskCenter() {
  const { t } = useTranslation(['admin', 'common']);
  const service = useAdminService();
  const [query, setQuery] = useState(initial);
  const [search, setSearch] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string>();
  const list = useApi(() => service.listTasks(query), {
    refreshDeps: [service, query],
    showErrorToast: false,
    onSuccess: ({ totalPage }) => {
      if (query.page > Math.max(1, totalPage)) setQuery({ ...query, page: Math.max(1, totalPage) });
    },
  });
  useInterval(
    () => {
      if (!list.loading && !document.hidden) list.refresh();
    },
    !list.error && !selected && !creating && list.data?.list.some((row) => active(row.status))
      ? 5000
      : undefined
  );
  const filter = (patch: Partial<TaskQuery>) => setQuery({ ...query, ...patch, page: 1 });
  function submit(value: string) {
    const id = value.trim();
    const bad = !!id && !validId(id);
    setInvalid(bad);
    if (!bad) filter({ taskId: id || undefined });
  }
  const columns: DataTableColumn<BatchTask>[] = [
    {
      id: 'name',
      label: t('tasks.name'),
      width: 'fill',
      align: 'start',
      isRowHeader: true,
      renderCell: (row) => (
        <AppButton variant="ghost" className={styles.name} onPress={() => setSelected(row.taskId)}>
          <DataTable.TextCell>{row.name}</DataTable.TextCell>
          <small>#{row.taskId}</small>
        </AppButton>
      ),
    },
    {
      id: 'status',
      label: t('tasks.status'),
      width: 'md',
      renderCell: (row) => (
        <span className={styles.status} data-state={row.status}>
          {t(`tasks.state.${row.status}`)}
        </span>
      ),
    },
    {
      id: 'type',
      label: t('tasks.type'),
      width: 'md',
      renderCell: (row) => t(`tasks.kind.${row.type}`),
    },
    {
      id: 'progress',
      label: t('tasks.progress'),
      width: 'lg',
      renderCell: (row) => (
        <div className={styles.progress}>
          <progress
            aria-label={t('tasks.progress')}
            value={row.successCount + row.failedCount}
            max={row.totalCount || 1}
          />
          <small>
            {row.successCount + row.failedCount} / {row.totalCount}
          </small>
        </div>
      ),
    },
    {
      id: 'failed',
      label: t('tasks.state.FAILED'),
      width: 'sm',
      renderCell: (row) => (
        <span data-state={row.failedCount ? 'FAILED' : undefined} className={styles.status}>
          {row.failedCount}
        </span>
      ),
    },
    {
      id: 'time',
      label: t('tasks.createdAt'),
      width: 'lg',
      renderCell: (row) => date(row.createTime),
    },
    {
      id: 'detail',
      label: t('tasks.operation'),
      width: 'md',
      renderCell: (row) => (
        <AppButton
          size="sm"
          variant="secondary"
          aria-label={t('tasks.detail') + ' · ' + row.name}
          onPress={() => setSelected(row.taskId)}
        >
          {t('tasks.detail')}
        </AppButton>
      ),
    },
  ];
  return (
    <div className={pageStyles.pageContainer}>
      <AdminPageHeader page="tasks" />
      <div className={styles.tools}>
        <SearchField
          aria-label={t('tasks.search')}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setInvalid(false);
          }}
          onClear={() => submit('')}
          onSubmit={submit}
          isInvalid={invalid}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={t('tasks.search')} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <Picker
          label={t('tasks.type')}
          value={query.type ?? 'all'}
          values={['all', ...taskTypes] as const}
          describe={(key) => (key === 'all' ? t('tasks.allTypes') : t(`tasks.kind.${key}`))}
          onChange={(type) => filter({ type: type === 'all' ? undefined : type })}
        />
        <Picker
          label={t('tasks.status')}
          value={query.status ?? 'all'}
          values={['all', ...taskStates] as const}
          describe={(key) => (key === 'all' ? t('tasks.allStates') : t(`tasks.state.${key}`))}
          onChange={(status) => filter({ status: status === 'all' ? undefined : status })}
        />
        <AppButton variant="secondary" onPress={() => submit(search)}>
          {t('actions.search', { ns: 'common' })}
        </AppButton>
        <AppButton
          variant="ghost"
          onPress={() => {
            setSearch('');
            setInvalid(false);
            setQuery({ ...initial });
          }}
        >
          {t('tasks.clear')}
        </AppButton>
        <AppButton variant="ghost" isDisabled={list.loading} onPress={list.refresh}>
          <RefreshCw size={16} />
          {t('actions.refresh', { ns: 'common' })}
        </AppButton>
        <AppButton className={styles.create} onPress={() => setCreating(true)}>
          <Plus size={16} />
          {t('tasks.create')}
        </AppButton>
      </div>
      {invalid && (
        <p role="alert" className={styles.error}>
          {t('tasks.badId')}
        </p>
      )}
      {list.error ? (
        <ErrorState
          title={t('tasks.loadError')}
          description={parseErrorMessage(list.error)}
          action={
            <AppButton onPress={list.refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
          }
        />
      ) : (
        <DataTable
          className={styles.taskTable}
          ariaLabel={t('page.tasks.title')}
          rowKey="taskId"
          columns={columns}
          items={list.data?.list ?? []}
          virtualized={false}
          loading={list.loading && !list.data}
          emptyText={t('tasks.empty')}
          pagination={{
            total: list.data?.total ?? 0,
            current: query.page,
            pageSize: query.size,
            onChange: (page) => setQuery({ ...query, page }),
            pageSizeControl: (
              <Picker
                label={t('announcement.pageSizeAria')}
                value={String(query.size)}
                values={['10', '20', '50']}
                describe={(value) => t('announcement.pageSize', { count: Number(value) })}
                onChange={(value) => filter({ size: Number(value) })}
              />
            ),
          }}
        />
      )}
      {creating && (
        <TaskEditor
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            setSelected(id);
            setQuery({ ...initial });
            setSearch('');
            setInvalid(false);
          }}
        />
      )}
      {selected && (
        <TaskDetail
          key={selected}
          taskId={selected}
          onClose={() => {
            setSelected(undefined);
            list.refresh();
          }}
        />
      )}
    </div>
  );
}

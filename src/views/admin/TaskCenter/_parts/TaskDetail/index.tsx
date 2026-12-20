import { toast } from '@heroui/react';
import { useInterval } from 'ahooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState } from '@/components/base/Feedback';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import AppAlertDialog from '@/components/business/AppAlertDialog';
import AppDisplayDialog from '@/components/business/AppDisplayDialog';
import { useAdminService } from '@/domains';
import { type ItemQuery, itemStates, type TaskItem } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';

import { downloadCsv } from '../../_common/csv';
import { actions, active, date } from '../../_common/model';
import Picker from '../../_common/Picker';
import styles from '../../_common/style.module.scss';
import type { TaskDetailProps } from './index.type';

type Command = ReturnType<typeof actions>[number];

export default function TaskDetail({ taskId, onClose }: TaskDetailProps) {
  const { t } = useTranslation(['admin', 'common']);
  const service = useAdminService();
  const [query, setQuery] = useState<ItemQuery>({ taskId, page: 1, size: 10 });
  const [confirm, setConfirm] = useState<Command>();
  const info = useApi(() => service.getTaskInfo(taskId), {
    showErrorToast: false,
    refreshDeps: [taskId],
  });
  const task = info.data;
  const items = useApi(() => service.listTaskItems(query), {
    refreshDeps: [query],
    showErrorToast: false,
    onSuccess: ({ totalPage }) => {
      if (query.page > Math.max(1, totalPage)) setQuery({ ...query, page: Math.max(1, totalPage) });
    },
  });
  function refresh() {
    info.refresh();
    items.refresh();
  }
  const change = useApi(
    async (command: Command) => {
      if (command === 'remove') return service.deleteTask(taskId);
      if (command === 'pause') return service.stopTask(taskId);
      return service.startTask(taskId);
    },
    {
      manual: true,
      onSuccess: (_, [command]) => {
        setConfirm(undefined);
        toast.success(t('tasks.changed'));
        if (command === 'remove') onClose();
        else refresh();
      },
      onErrorEffect: () => {
        setConfirm(undefined);
        refresh();
      },
    }
  );
  const exporting = useApi(
    async () => {
      const rows = [[t('tasks.item'), t('tasks.target'), t('tasks.errorCode'), t('tasks.reason')]];
      let page = 1;
      while (true) {
        const data = await service.listTaskItems({ taskId, status: 'FAILED', page, size: 100 });
        for (const row of data.list)
          rows.push([row.itemId, row.target, String(row.errorCode ?? ''), row.errorMessage ?? '']);
        if (page >= data.totalPage || !data.list.length) break;
        page++;
      }
      downloadCsv('failed-' + taskId + '.csv', rows);
    },
    { manual: true }
  );
  const busy = change.loading || exporting.loading;
  const checking = info.loading || items.loading;
  useInterval(
    () => {
      if (!checking && !document.hidden) refresh();
    },
    task && active(task.status) && !busy && !confirm && !info.error && !items.error
      ? 4000
      : undefined
  );
  const columns: DataTableColumn<TaskItem>[] = [
    {
      id: 'itemId',
      label: t('tasks.item'),
      isRowHeader: true,
      width: 'lg',
      renderCell: (r) => r.itemId,
    },
    {
      id: 'target',
      label: t('tasks.target'),
      width: 'lg',
      renderCell: (r) => <DataTable.TextCell>{r.target}</DataTable.TextCell>,
    },
    {
      id: 'status',
      label: t('tasks.status'),
      width: 'md',
      renderCell: (r) => (
        <span className={styles.status} data-state={r.status}>
          {t(`tasks.state.${r.status}`)}
        </span>
      ),
    },
    {
      id: 'result',
      label: t('tasks.outcome'),
      width: 'fill',
      align: 'start',
      renderCell: (r) =>
        r.status === 'FAILED' ? (
          <span className={styles.error}>
            {[r.errorCode, r.errorMessage].filter((v) => v !== null).join(' · ') || '—'}
          </span>
        ) : (
          (r.resultId ?? '—')
        ),
    },
  ];
  const error = info.error ?? items.error;
  return (
    <>
      <AppDisplayDialog
        size="lg"
        isOpen
        title={task?.name ?? t('tasks.detail')}
        classNames={{ heading: styles.taskHeading }}
        description={'#' + taskId}
        isDismissable={!busy}
        onOpenChange={(open) => {
          if (!open && !busy) onClose();
        }}
        closeText={busy ? false : undefined}
        dialogClassName={styles.detail}
        showCloseTrigger={!busy}
      >
        <div className={styles.stack}>
          {error && (
            <ErrorState
              title={t('tasks.loadError')}
              description={parseErrorMessage(error)}
              action={
                <AppButton onPress={refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
              }
            />
          )}
          {!task && !error && <p role="status">{t('tasks.loading')}</p>}
          {task && !info.error && (
            <>
              <div className={styles.row}>
                <strong>{t(`tasks.kind.${task.type}`)}</strong>
                <span className={styles.status} data-state={task.status}>
                  {t(`tasks.state.${task.status}`)}
                </span>
                <span className={styles.muted}>
                  {t('tasks.operator')} #{task.operatorUserId}
                </span>
                <AppButton
                  size="sm"
                  variant="ghost"
                  isDisabled={checking || busy}
                  onPress={refresh}
                >
                  {t('actions.refresh', { ns: 'common' })}
                </AppButton>
                {actions(task.status).map((action) => (
                  <AppButton
                    key={action}
                    size="sm"
                    variant={action === 'remove' ? 'danger' : 'primary'}
                    isDisabled={busy || checking}
                    onPress={() => setConfirm(action)}
                  >
                    {t(`tasks.action.${action}`)}
                  </AppButton>
                ))}
              </div>
              <div className={styles.row}>
                {(['createTime', 'startTime', 'finishTime'] as const).map((key) => (
                  <small key={key}>
                    {t(`tasks.${key}`)} · {date(task[key])}
                  </small>
                ))}
              </div>
              <dl className={styles.metrics}>
                {(
                  [
                    'totalCount',
                    'pendingCount',
                    'runningCount',
                    'successCount',
                    'failedCount',
                  ] as const
                ).map((key) => (
                  <div key={key}>
                    <dt>{t(`tasks.${key}`)}</dt>
                    <dd>{task[key]}</dd>
                  </div>
                ))}
              </dl>
              {task.status === 'PAUSING' && <p role="status">{t('tasks.stopping')}</p>}
              <div className={styles.tools}>
                <Picker
                  label={t('tasks.itemStatus')}
                  value={query.status ?? 'all'}
                  values={['all', ...itemStates] as const}
                  describe={(key) =>
                    key === 'all' ? t('tasks.allItems') : t(`tasks.state.${key}`)
                  }
                  onChange={(status) =>
                    setQuery({ ...query, page: 1, status: status === 'all' ? undefined : status })
                  }
                />
                <AppButton
                  variant="secondary"
                  isDisabled={busy || !task.failedCount}
                  onPress={() => exporting.run()}
                >
                  {t('tasks.export')}
                </AppButton>
              </div>
              {!items.error && (
                <DataTable
                  className={styles.itemTable}
                  ariaLabel={t('tasks.items')}
                  rowKey="itemId"
                  virtualized={false}
                  columns={columns}
                  items={items.data?.list ?? []}
                  loading={items.loading && !items.data}
                  emptyText={t('tasks.noItems')}
                  pagination={{
                    total: items.data?.total ?? 0,
                    current: query.page,
                    pageSize: query.size,
                    onChange: (page) => setQuery({ ...query, page }),
                  }}
                />
              )}
            </>
          )}
        </div>
      </AppDisplayDialog>
      {confirm && task && (
        <AppAlertDialog
          isOpen
          type={confirm === 'remove' ? 'danger' : 'warning'}
          title={t(`tasks.action.${confirm}`) + ' · ' + task.name}
          classNames={{ heading: styles.taskHeading }}
          description={t(`tasks.confirm.${confirm}`)}
          confirmText={t(`tasks.action.${confirm}`)}
          isConfirmLoading={change.loading}
          isConfirmDisabled={!actions(task.status).some((key) => key === confirm)}
          onOpenChange={(open) => {
            if (!open && !change.loading) setConfirm(undefined);
          }}
          onConfirm={() => change.run(confirm)}
        />
      )}
    </>
  );
}

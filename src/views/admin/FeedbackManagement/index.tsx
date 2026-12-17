import { toast } from '@heroui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ErrorState } from '@/components/base/Feedback';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import TableRowActions from '@/components/base/Table/shared/TableRowActions';
import { FEEDBACK_TYPE, type FeedbackType, useAdminService } from '@/domains';
import { type AdminFeedback, FEEDBACK_STATUS, type FeedbackStatus } from '@/domains/Admin';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';
import { formatTimestampToDateTime } from '@/utils/format/formatTime';
import AdminPageHeader from '@/views/admin/_common/AdminPageHeader';

import styles from '../style.module.scss';
import FeedbackDetail from './_parts/FeedbackDetail';
import FeedbackSelect from './_parts/FeedbackSelect';

const PAGE_SIZES = [10, 20, 50];
const ALL = 'all';

export default function FeedbackManagement() {
  const { t } = useTranslation(['admin', 'shell', 'common']);
  const service = useAdminService();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [type, setType] = useState<FeedbackType>();
  const [status, setStatus] = useState<FeedbackStatus>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = useApi(() => service.listFeedback({ page, size, type, status }), {
    refreshDeps: [service, page, size, type, status],
    showErrorToast: false,
    onSuccess: (result) => {
      const lastPage = Math.max(1, result.totalPage);
      if (page > lastPage) setPage(lastPage);
    },
  });
  const update = useApi(
    (id: string, value: FeedbackStatus) => service.updateFeedbackStatus(id, value),
    {
      manual: true,
      onSuccess: () => {
        toast.success(t('feedback.updated'));
        list.refresh();
      },
    }
  );
  const typeOptions = FEEDBACK_TYPE.options.map(({ value }) => ({
    value,
    label: t(`feedback.type.${value}`, { ns: 'shell' }),
  }));
  const statusOptions = FEEDBACK_STATUS.options.map(({ value }) => ({
    value,
    label: t(`feedback.states.${value}`),
  }));
  const dash = t('placeholder.dash', { ns: 'common' });
  const columns: DataTableColumn<AdminFeedback>[] = [
    {
      id: 'content',
      label: t('feedback.content'),
      width: 'fill',
      align: 'start',
      isRowHeader: true,
      renderCell: (row) => <DataTable.TextCell>{row.content || dash}</DataTable.TextCell>,
    },
    {
      id: 'user',
      label: t('feedback.user'),
      width: 'md',
      renderCell: (row) => <DataTable.TextCell>{row.userId ?? dash}</DataTable.TextCell>,
    },
    {
      id: 'types',
      label: t('feedback.type'),
      width: 'md',
      renderCell: (row) => (
        <DataTable.TextCell>
          {row.types.map((value) => t(`feedback.type.${value}`, { ns: 'shell' })).join(' / ') ||
            dash}
        </DataTable.TextCell>
      ),
    },
    {
      id: 'status',
      label: t('feedback.status'),
      width: 'md',
      renderCell: (row) => (
        <FeedbackSelect
          label={t('feedback.status')}
          value={row.status}
          options={statusOptions}
          disabled={update.loading || list.loading}
          onChange={(value) => {
            if (FEEDBACK_STATUS.isValue(value) && value !== row.status) update.run(row.id, value);
          }}
        />
      ),
    },
    {
      id: 'createTime',
      label: t('feedback.submitted'),
      width: 'lg',
      renderCell: (row) => (
        <DataTable.TextCell>{formatTimestampToDateTime(row.createTime) || dash}</DataTable.TextCell>
      ),
    },
    {
      id: 'actions',
      label: t('feedback.actions'),
      width: 'sm',
      renderCell: (row) => (
        <TableRowActions
          actions={[{ key: 'detail', label: t('feedback.detail') }]}
          ariaLabel={t('feedback.detail')}
          onAction={() => setSelectedId(row.id)}
        />
      ),
    },
  ];
  return (
    <div className={styles.pageContainer}>
      <AdminPageHeader page="feedback" />
      {list.error && !list.loading ? (
        <ErrorState
          title={t('feedback.loadError')}
          description={parseErrorMessage(list.error)}
          action={
            <AppButton onPress={list.refresh}>{t('actions.retry', { ns: 'common' })}</AppButton>
          }
        />
      ) : (
        <DataTable
          ariaLabel={t('page.feedback.title')}
          items={list.data?.list ?? []}
          rowKey="id"
          virtualized={false}
          columns={columns}
          loading={list.loading}
          refreshing={list.loading}
          emptyText={t('feedback.empty')}
          toolbar={
            <>
              <FeedbackSelect
                label={t('feedback.type')}
                value={type ?? ALL}
                options={[{ value: ALL, label: t('feedback.allTypes') }, ...typeOptions]}
                onChange={(value) => {
                  setPage(1);
                  setType(FEEDBACK_TYPE.isValue(value) ? value : undefined);
                }}
              />
              <FeedbackSelect
                label={t('feedback.status')}
                value={status ?? ALL}
                options={[{ value: ALL, label: t('feedback.allStatuses') }, ...statusOptions]}
                onChange={(value) => {
                  setPage(1);
                  setStatus(FEEDBACK_STATUS.isValue(value) ? value : undefined);
                }}
              />
              <AppButton
                variant="secondary"
                onPress={() => {
                  if (page === 1) list.refresh();
                  else setPage(1);
                }}
              >
                {t('actions.refresh', { ns: 'common' })}
              </AppButton>
            </>
          }
          pagination={{
            total: list.data?.total ?? 0,
            current: page,
            pageSize: size,
            onChange: setPage,
            pageSizeControl: (
              <FeedbackSelect
                label={t('feedback.pageSize')}
                value={String(size)}
                options={PAGE_SIZES.map((count) => ({
                  value: String(count),
                  label: t('announcement.pageSize', { count }),
                }))}
                onChange={(value) => {
                  setPage(1);
                  setSize(Number(value));
                }}
              />
            ),
          }}
        />
      )}
      {selectedId && (
        <FeedbackDetail
          key={selectedId}
          feedbackId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

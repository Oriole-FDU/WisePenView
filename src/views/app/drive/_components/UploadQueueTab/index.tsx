import { ProgressBar } from '@heroui/react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { DataTable, type DataTableColumn } from '@/components/base/Table';
import { formatFileSize } from '@/utils/format/formatFileSize';

import { formatFileType, type UploadQueueRow } from './_common/uploadQueueModel';
import { useUploadQueue } from './_hooks/useUploadQueue';
import type { UploadProgressCellProps } from './index.type';
import styles from './style.module.scss';

function UploadQueueTab() {
  const { t } = useTranslation(['drive', 'common']);
  const { items, listLoading, retryingKey, cancelingKey, retryPendingUpload, cancelPendingUpload } =
    useUploadQueue();

  const columns = [
    {
      id: 'filename',
      label: t('uploadQueue.columns.filename'),
      width: 'fill',
      isRowHeader: true,
      renderCell: (row) => (
        <span className={styles.nameText}>{row.documentName || t('node.unnamedFile')}</span>
      ),
    },
    {
      id: 'fileType',
      label: t('uploadQueue.columns.type'),
      width: 'sm',
      renderCell: (row) => formatFileType(row.fileType),
    },
    {
      id: 'size',
      label: t('uploadQueue.columns.size'),
      width: 'sm',
      renderCell: (row) => formatFileSize(row.size),
    },
    {
      id: 'progress',
      label: t('uploadQueue.columns.progress'),
      width: 'lg',
      renderCell: (row) => <UploadProgressCell row={row} />,
    },
    {
      id: 'action',
      label: '',
      width: 'md',
      align: 'end',
      renderCell: (row) => {
        if (!row.retryable && !row.cancelable) return null;
        return (
          <div className={styles.actionGroup}>
            {row.retryable ? (
              <AppButton
                variant="ghost"
                size="sm"
                isDisabled={Boolean(row.taskId) && retryingKey === `${row.taskKind}:${row.taskId}`}
                onPress={() => {
                  if (row.taskId) retryPendingUpload(row.taskKind, row.taskId);
                }}
              >
                {t('actions.retry', { ns: 'common' })}
              </AppButton>
            ) : null}
            {row.cancelable ? (
              <AppButton
                variant="danger"
                size="sm"
                isDisabled={Boolean(row.taskId) && cancelingKey === `${row.taskKind}:${row.taskId}`}
                onPress={() => {
                  if (row.taskId) cancelPendingUpload(row.taskKind, row.taskId);
                }}
              >
                {t('actions.cancel', { ns: 'common' })}
              </AppButton>
            ) : null}
          </div>
        );
      },
    },
  ] satisfies DataTableColumn<UploadQueueRow>[];

  return (
    <div className={styles.wrapper}>
      <main className={styles.listArea}>
        <DataTable<UploadQueueRow>
          ariaLabel={t('uploadQueue.aria')}
          rowKey="queueRowKey"
          items={items}
          columns={columns}
          loading={listLoading}
          emptyText={t('uploadQueue.empty')}
          summary={false}
        />
      </main>
    </div>
  );
}

function UploadProgressCell({ row }: UploadProgressCellProps) {
  const { t } = useTranslation('drive');
  const { presentation } = row;

  if (presentation.kind === 'done') {
    return (
      <div className={styles.statusLine} role="status">
        <span className={styles.progressLabel}>{presentation.label}</span>
        <CircleCheck className={styles.doneIcon} aria-hidden="true" size={17} strokeWidth={2} />
      </div>
    );
  }

  if (presentation.kind === 'error') {
    return (
      <div className={styles.statusLine}>
        <span className={styles.errorLabel} title={presentation.label}>
          {presentation.label}
        </span>
        <CircleAlert className={styles.errorIcon} aria-hidden="true" size={17} strokeWidth={2} />
      </div>
    );
  }

  const isLoading = presentation.kind === 'loading';

  return (
    <div className={styles.progressCell} aria-busy={isLoading || undefined}>
      <div className={styles.progressMeta}>
        <span className={styles.progressLabel} title={presentation.label}>
          {presentation.label}
        </span>
        {presentation.kind === 'progress' ? (
          <span className={styles.progressValue}>{presentation.progress}%</span>
        ) : null}
      </div>
      <ProgressBar
        aria-label={t('uploadQueue.status.progressAria', {
          name: row.documentName || t('node.unnamedFile'),
          status: presentation.label,
        })}
        color="accent"
        isIndeterminate={isLoading}
        size="sm"
        value={presentation.kind === 'progress' ? presentation.progress : undefined}
      >
        <ProgressBar.Track className={styles.progressTrack}>
          <ProgressBar.Fill className={styles.progressFill} />
        </ProgressBar.Track>
      </ProgressBar>
    </div>
  );
}

export default UploadQueueTab;

import { toast } from '@heroui/react';
import { CloudUpload, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import AppModal from '@/components/base/AppModal';
import { AppButton } from '@/components/base/Button';
import { UploadZone } from '@/components/base/Input';
import {
  DRIVE_VIDEO_FILE_ACCEPT,
  getSupportedDriveVideoFiles,
  useDriveVideoUpload,
} from '@/components/business/Drive/_common/useDriveVideoUpload';

import type { UploadVideoModalProps } from './index.type';
import styles from './style.module.scss';

export default function UploadVideoModal({
  isOpen,
  pathTagId,
  onOpenChange,
  onSuccess,
}: UploadVideoModalProps) {
  const { t } = useTranslation(['drive', 'common']);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { queueVideos } = useDriveVideoUpload({ pathTagId, onSuccess });

  const handleFilesChange = (files: File[]) => {
    const supportedFiles = getSupportedDriveVideoFiles(files);
    if (supportedFiles.length !== files.length) {
      toast.warning(t('videoUpload.feedback.unsupportedType'));
    }
    setSelectedFiles(supportedFiles);
  };
  const handleClose = () => {
    setSelectedFiles([]);
    onOpenChange(false);
  };
  const handleSubmit = () => {
    if (selectedFiles.length === 0) {
      toast.warning(t('videoUpload.feedback.selectFile'));
      return;
    }
    queueVideos(selectedFiles);
    toast.success(t('videoUpload.feedback.queued', { count: selectedFiles.length }));
    setSelectedFiles([]);
    onOpenChange(false);
  };

  return (
    <AppModal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (open) onOpenChange(true);
        else handleClose();
      }}
      title={t('videoUpload.title')}
      size="lg"
      containerClassName={styles.container}
      dialogClassName={styles.dialog}
      bodyClassName={styles.body}
      actions={
        <>
          <AppButton variant="secondary" onPress={handleClose}>
            <X size={14} strokeWidth={1.8} />
            {t('actions.cancel', { ns: 'common' })}
          </AppButton>
          <AppButton
            variant="primary"
            isDisabled={selectedFiles.length === 0}
            onPress={handleSubmit}
          >
            <CloudUpload size={15} strokeWidth={1.8} />
            {t('videoUpload.addToQueue')}
          </AppButton>
        </>
      }
    >
      <UploadZone
        files={selectedFiles}
        multiple
        accept={DRIVE_VIDEO_FILE_ACCEPT}
        label={t('videoUpload.zoneLabel')}
        onFilesChange={handleFilesChange}
      />
      <p className={styles.limits}>{t('videoUpload.limits')}</p>
    </AppModal>
  );
}

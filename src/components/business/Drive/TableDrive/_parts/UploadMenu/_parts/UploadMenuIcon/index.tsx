import { CloudUpload, FileInput } from 'lucide-react';

import EntryIcon from '@/components/business/Icons/EntryIcon';

import type { UploadMenuIconProps } from './index.type';

export default function UploadMenuIcon({ id }: UploadMenuIconProps) {
  switch (id) {
    case 'importNote':
      return <FileInput size={16} color="currentColor" aria-hidden="true" />;
    case 'uploadDocument':
      return <CloudUpload size={16} color="currentColor" aria-hidden="true" />;
    case 'uploadVideo':
      return (
        <EntryIcon entryType="resource" resourceIconType="video" size={16} color="currentColor" />
      );
  }
}

import { toast } from '@heroui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  createResourceEmbedBlockProps,
  RESOURCE_EMBED_BLOCK_TYPE,
} from '@/components/editors/Note/_common/resourceEmbedProtocol';
import type { DriveResourceNode } from '@/domains/Drive';

import { NoteResourceEmbedPickerContext } from '../../_common/context';
import { toBlockUpdate } from '../../editorMenus/utils';
import ResourceEmbedPickerModal from '../ResourceEmbedPickerModal';
import type { ResourceEmbedPickerHostProps } from './index.type';

export default function ResourceEmbedPickerHost({
  editor,
  children,
}: ResourceEmbedPickerHostProps) {
  const { t } = useTranslation('note');
  const [anchorBlockId, setAnchorBlockId] = useState<string | null>(null);

  const closePicker = () => {
    setAnchorBlockId(null);
  };

  const handleConfirm = (resource: DriveResourceNode) => {
    const resourceId = resource.resourceId.trim();
    const resourceType = resource.resourceType?.trim();
    if (!anchorBlockId || !resourceId || !resourceType) {
      toast.warning(t('resourceEmbed.invalid'));
      return;
    }

    const anchorBlock = editor.getBlock(anchorBlockId);
    if (!anchorBlock) {
      toast.warning(t('resourceEmbed.anchorMissing'));
      closePicker();
      return;
    }

    editor.updateBlock(
      anchorBlock,
      toBlockUpdate({
        type: RESOURCE_EMBED_BLOCK_TYPE,
        props: {
          ...createResourceEmbedBlockProps({ resourceId, resourceType }),
        },
      })
    );
    closePicker();
  };

  return (
    <NoteResourceEmbedPickerContext.Provider value={{ openResourceEmbedPicker: setAnchorBlockId }}>
      {children}
      {anchorBlockId !== null ? (
        <ResourceEmbedPickerModal onOpenChange={closePicker} onConfirm={handleConfirm} />
      ) : null}
    </NoteResourceEmbedPickerContext.Provider>
  );
}

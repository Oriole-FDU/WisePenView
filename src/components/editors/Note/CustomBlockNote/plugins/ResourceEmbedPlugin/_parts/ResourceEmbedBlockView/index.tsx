import { useTranslation } from 'react-i18next';

import ResourceEmbed from '@/components/business/Resource/ResourceEmbed';
import {
  buildResourceEmbedLink,
  createResourceEmbedBlockProps,
  parseResourceEmbed,
} from '@/components/editors/Note/_common/resourceEmbedProtocol';

import { useNoteEditorReadOnlyContext } from '../../../../engines/editor/_context';
import styles from '../../style.module.scss';
import type { ResourceEmbedBlockViewProps } from './index.type';

export default function ResourceEmbedBlockView({ block, editor }: ResourceEmbedBlockViewProps) {
  const { t } = useTranslation('note');
  const readOnly = useNoteEditorReadOnlyContext();
  const parsed = parseResourceEmbed(block);

  if (parsed.kind === 'invalid') {
    return (
      <div className={styles.invalid} contentEditable={false}>
        {t('resourceEmbed.invalid')}
      </div>
    );
  }

  const handleCollapsedChange = (collapsed: boolean) => {
    if (readOnly) return;
    editor.updateBlock(block, {
      props: createResourceEmbedBlockProps({
        ...parsed.value,
        collapsed,
      }),
    });
  };

  return (
    <ResourceEmbed
      resourceId={parsed.value.resourceId}
      resourceType={parsed.value.resourceType}
      fallbackHref={buildResourceEmbedLink(parsed.value.resourceId, parsed.value.resourceType)}
      collapsed={parsed.value.collapsed}
      noteReadOnly={readOnly}
      onCollapsedChange={handleCollapsedChange}
    />
  );
}

import type { DefaultReactSuggestionItem } from '@blocknote/react';
import { FileText } from 'lucide-react';
import { createElement } from 'react';

import i18n from '@/i18n';

import type { NoteResourceEmbedPickerHandler, PluginEditor } from '../../registry/types';

const RESOURCE_EMBED_SLASH_MENU_KEY = 'resource_embed';

export function createResourceEmbedSlashMenuItem(
  editor: PluginEditor,
  openResourceEmbedPicker: NoteResourceEmbedPickerHandler
): DefaultReactSuggestionItem {
  return {
    key: RESOURCE_EMBED_SLASH_MENU_KEY,
    title: i18n.t('slashMenu.item.resourceEmbed', { ns: 'note' }),
    group: 'common',
    aliases: [
      'document',
      'doc',
      'file',
      'embed',
      'resource',
      'questionnaire',
      'survey',
      '文档',
      '资源',
      '问卷',
    ],
    subtext: i18n.t('slashMenu.item.resourceEmbedDescription', { ns: 'note' }),
    icon: createElement(FileText, { size: 18 }),
    onItemClick: () => {
      const anchorBlockId = editor.getTextCursorPosition().block.id;
      openResourceEmbedPicker(anchorBlockId);
    },
  } as DefaultReactSuggestionItem & { key: string };
}

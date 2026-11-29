import { insertOrUpdateBlockForSlashMenu } from '@blocknote/core/extensions';
import type { DefaultReactSuggestionItem } from '@blocknote/react';
import { Sigma } from 'lucide-react';
import { createElement } from 'react';

import i18n from '@/i18n';

import type { PluginEditor } from '../../registry/types';
import { openMathBlockEditor } from './latexEditing';

/** `insertOrUpdateBlockForSlashMenu` 第二个参数的类型（PartialBlock<...>） */
type SlashMenuPartialBlock = Parameters<typeof insertOrUpdateBlockForSlashMenu>[1];

/**
 * 「公式」菜单项：点击后插入空 `math` 块并触发块内自动进入编辑态。
 */
export function createMathSlashMenuItem(editor: PluginEditor): DefaultReactSuggestionItem {
  const mathBlock = {
    type: 'math',
    props: { expression: '' },
  } as unknown as SlashMenuPartialBlock;
  return {
    title: i18n.t('slashMenu.item.math', { ns: 'note' }),
    group: 'advanced',
    aliases: ['math', 'katex', 'latex', 'block', '块', 'equation', '独立'],
    subtext: i18n.t('slashMenu.item.mathDescription', { ns: 'note' }),
    icon: createElement(Sigma, { size: 18 }),
    onItemClick: () => {
      const inserted = insertOrUpdateBlockForSlashMenu(editor, mathBlock);
      openMathBlockEditor(editor.prosemirrorView, inserted.id);
    },
  };
}

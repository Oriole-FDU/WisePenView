import { buildResourceEmbedLink } from '@/components/editors/Note/_common/resourceEmbedProtocol';

import type { NoteBlockPlugin, NotePluginBundle } from '../../registry/types';
import { createResourceEmbedBlockSpec } from './ResourceEmbedBlock';
import { createResourceEmbedSlashMenuItem } from './slashMenuItem';

const resourceEmbedBlockPlugin = {
  kind: 'block',
  id: 'resource.embed.block',
  type: 'resourceEmbed',
  contentModel: 'none',
  spec: createResourceEmbedBlockSpec(),
  capabilities: {
    markdownImport: {
      support: 'unsupported',
      reason: 'Markdown 不携带云盘资源身份，不能安全恢复内嵌关系',
    },
    markdownExport: { support: 'custom' },
    aiDiff: {
      support: 'unsupported',
      reason: '内嵌资源由引用关系驱动，不接受 AI 内容改写',
    },
    plainText: { support: 'custom' },
    findReplace: {
      support: 'unsupported',
      reason: '资源块不包含可替换文本',
    },
    print: { support: 'custom' },
  },
  selection: {
    inspect: (block, context) => {
      const props =
        typeof block.props === 'object' && block.props !== null
          ? (block.props as Record<string, unknown>)
          : {};
      const resourceId = typeof props.resourceId === 'string' ? props.resourceId : '';
      const resourceType = typeof props.resourceType === 'string' ? props.resourceType : '';
      return {
        selected: context.selected,
        text:
          resourceId && resourceType
            ? buildResourceEmbedLink(resourceId, resourceType)
            : context.selectedText,
      };
    },
  },
  slashMenu: (context) =>
    context.openResourceEmbedPicker
      ? [createResourceEmbedSlashMenuItem(context.editor, context.openResourceEmbedPicker)]
      : [],
  print: {
    styles: [
      `.note-print-body .bn-block-content[data-content-type='resourceEmbed'] {
  break-inside: avoid-page;
}`,
    ],
  },
  plainText: {
    project: (block) => {
      const props =
        typeof block.props === 'object' && block.props !== null
          ? (block.props as Record<string, unknown>)
          : {};
      const resourceId = typeof props.resourceId === 'string' ? props.resourceId : '';
      const resourceType = typeof props.resourceType === 'string' ? props.resourceType : '';
      return resourceId && resourceType ? buildResourceEmbedLink(resourceId, resourceType) : '';
    },
  },
  markdownExport: {
    project: (block) => block,
    renderMarkdown(block) {
      const props =
        typeof block.props === 'object' && block.props !== null
          ? (block.props as Record<string, unknown>)
          : {};
      const resourceId = typeof props.resourceId === 'string' ? props.resourceId : '';
      const resourceType = typeof props.resourceType === 'string' ? props.resourceType : '';
      if (!resourceId || !resourceType) return '';
      return `[云盘资源](${buildResourceEmbedLink(resourceId, resourceType)})`;
    },
  },
} satisfies NoteBlockPlugin;

export const resourceEmbedPlugin = {
  kind: 'bundle',
  id: 'resource.embed',
  children: [resourceEmbedBlockPlugin],
} satisfies NotePluginBundle;

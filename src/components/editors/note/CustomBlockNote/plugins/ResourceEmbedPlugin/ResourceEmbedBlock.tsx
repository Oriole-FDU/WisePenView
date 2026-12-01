import type { BlockConfig } from '@blocknote/core';
import { createReactBlockSpec, type ReactCustomBlockRenderProps } from '@blocknote/react';

import { RESOURCE_EMBED_BLOCK_TYPE } from '@/components/editors/note/_common/resourceEmbedProtocol';

import ResourceEmbedBlockExternalHtml from './_parts/ResourceEmbedBlockExternalHtml';
import ResourceEmbedBlockView from './_parts/ResourceEmbedBlockView';

const resourceEmbedBlockPropSchema = {
  resourceId: {
    default: '',
  },
  resourceType: {
    default: '',
  },
  collapsed: {
    default: false,
  },
} as const;

export const resourceEmbedBlockConfig = {
  type: RESOURCE_EMBED_BLOCK_TYPE,
  propSchema: resourceEmbedBlockPropSchema,
  content: 'none',
} as const satisfies BlockConfig<
  typeof RESOURCE_EMBED_BLOCK_TYPE,
  typeof resourceEmbedBlockPropSchema,
  'none'
>;

export type ResourceEmbedBlockRenderProps = ReactCustomBlockRenderProps<
  typeof resourceEmbedBlockConfig
>;

export const createResourceEmbedBlockSpec = createReactBlockSpec(resourceEmbedBlockConfig, {
  render: (props) => <ResourceEmbedBlockView {...props} />,
  toExternalHTML: (props) => <ResourceEmbedBlockExternalHtml block={props.block} />,
});

import {
  buildResourceEmbedLink,
  parseResourceEmbed,
} from '@/components/editors/Note/_common/resourceEmbedProtocol';

import type { ResourceEmbedBlockExternalHtmlProps } from './index.type';

export default function ResourceEmbedBlockExternalHtml({
  block,
}: ResourceEmbedBlockExternalHtmlProps) {
  const parsed = parseResourceEmbed(block);
  const href =
    parsed.kind === 'valid'
      ? buildResourceEmbedLink(parsed.value.resourceId, parsed.value.resourceType)
      : '';
  return <a href={href}>resource</a>;
}

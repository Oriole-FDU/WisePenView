export const RESOURCE_EMBED_BLOCK_TYPE = 'resourceEmbed';

const RESOURCE_LINK_PROTOCOL = 'wisepen://resource/';

export interface ResourceEmbedBlockProps {
  resourceId: string;
  resourceType: string;
  /** 收起时只显示标题行，展开时渲染资源预览。 */
  collapsed: boolean;
}

export type ResourceEmbedParseResult =
  | {
      kind: 'valid';
      value: ResourceEmbedBlockProps;
    }
  | {
      kind: 'invalid';
      reason: 'unexpected-block-type' | 'missing-resource-id' | 'missing-resource-type';
    };

function normalizeNonBlankString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

export function normalizeResourceEmbedCollapsed(value: unknown): boolean {
  return typeof value === 'boolean' ? value : false;
}

export function normalizeResourceEmbedResourceType(value: unknown): string | undefined {
  return normalizeNonBlankString(value)?.toUpperCase();
}

export function createResourceEmbedBlockProps(
  params: Partial<ResourceEmbedBlockProps>
): ResourceEmbedBlockProps {
  return {
    resourceId: normalizeNonBlankString(params.resourceId) ?? '',
    resourceType: normalizeResourceEmbedResourceType(params.resourceType) ?? '',
    collapsed: normalizeResourceEmbedCollapsed(params.collapsed),
  };
}

export function parseResourceEmbed(input: {
  type?: unknown;
  props?: unknown;
}): ResourceEmbedParseResult {
  if (input.type !== RESOURCE_EMBED_BLOCK_TYPE) {
    return { kind: 'invalid', reason: 'unexpected-block-type' };
  }

  const props =
    typeof input.props === 'object' && input.props !== null
      ? (input.props as Record<string, unknown>)
      : {};
  const resourceId = normalizeNonBlankString(props.resourceId);
  if (!resourceId) {
    return { kind: 'invalid', reason: 'missing-resource-id' };
  }
  const resourceType = normalizeResourceEmbedResourceType(props.resourceType);
  if (!resourceType) {
    return { kind: 'invalid', reason: 'missing-resource-type' };
  }

  return {
    kind: 'valid',
    value: {
      resourceId,
      resourceType,
      collapsed: normalizeResourceEmbedCollapsed(props.collapsed),
    },
  };
}

export function buildResourceEmbedLink(resourceId: string, resourceType: string): string {
  return `${RESOURCE_LINK_PROTOCOL}${encodeURIComponent(resourceType.trim().toUpperCase())}/${encodeURIComponent(resourceId.trim())}`;
}

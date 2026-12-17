/** ResourceEmbed 展示能力注册；domain 只提供资源类型值，不感知具体 View。 */
export const RESOURCE_EMBED_DOCUMENT_RESOURCE_TYPES = [
  'PDF',
  'DOC',
  'DOCX',
  'PPT',
  'PPTX',
  'XLS',
  'XLSX',
] as const;

export const RESOURCE_EMBED_VIDEO_RESOURCE_TYPES = ['VIDEO'] as const;

export const RESOURCE_EMBED_QUESTIONNAIRE_RESOURCE_TYPES = ['QUESTIONNAIRE'] as const;

export const RESOURCE_EMBED_SUPPORTED_RESOURCE_TYPES = [
  ...RESOURCE_EMBED_DOCUMENT_RESOURCE_TYPES,
  ...RESOURCE_EMBED_VIDEO_RESOURCE_TYPES,
  ...RESOURCE_EMBED_QUESTIONNAIRE_RESOURCE_TYPES,
] as const;

export type ResourceEmbedViewKind = 'document' | 'video' | 'questionnaire';

export function resolveResourceEmbedViewKind(
  resourceType: string
): ResourceEmbedViewKind | undefined {
  const normalizedType = resourceType.trim().toUpperCase();
  if ((RESOURCE_EMBED_DOCUMENT_RESOURCE_TYPES as readonly string[]).includes(normalizedType)) {
    return 'document';
  }
  if ((RESOURCE_EMBED_VIDEO_RESOURCE_TYPES as readonly string[]).includes(normalizedType)) {
    return 'video';
  }
  if ((RESOURCE_EMBED_QUESTIONNAIRE_RESOURCE_TYPES as readonly string[]).includes(normalizedType)) {
    return 'questionnaire';
  }
  return undefined;
}

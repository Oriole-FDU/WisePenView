import type { EnumValue } from '@/utils/type/enum';
import { defineEnum } from '@/utils/type/enum';

export const RESOURCE_KIND = defineEnum({
  NOTE: 'note',
  DRAWIO: 'drawio',
  FILE: 'file',
  SKILL: 'skill',
  AGENT: 'agent',
  QUESTIONNAIRE: 'questionnaire',
  HTML: 'html',
  VIDEO: 'video',
} as const);

export type ResourceKind = EnumValue<typeof RESOURCE_KIND>;

export const RESOURCE_VIEWER = defineEnum({
  OFFICE: 'office',
  PDF_PREVIEW: 'pdfPreview',
  NOTE: 'note',
  DRAWIO: 'drawio',
  SKILL: 'skill',
  AGENT: 'agent',
  QUESTIONNAIRE: 'questionnaire',
  HTML: 'html',
  VIDEO: 'video',
} as const);

export type ResourceViewer = EnumValue<typeof RESOURCE_VIEWER>;

export interface ResourceTarget {
  resourceType?: string;
  resourceId?: string;
  resourceName?: string;
  viewer?: string;
}

export interface ResourceViewerResolveParams {
  resourceType?: string;
  viewer?: string;
}

const DOCUMENT_RESOURCE_TYPE_VALUES = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'] as const;
const OFFICE_RESOURCE_TYPE_VALUES = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'] as const;

type DocumentResourceType = (typeof DOCUMENT_RESOURCE_TYPE_VALUES)[number];
type OfficeResourceType = (typeof OFFICE_RESOURCE_TYPE_VALUES)[number];

const DOCUMENT_RESOURCE_TYPES = new Set<string>(DOCUMENT_RESOURCE_TYPE_VALUES);
const OFFICE_RESOURCE_TYPES = new Set<string>(OFFICE_RESOURCE_TYPE_VALUES);

const normalizeToken = (value?: string): string | undefined => {
  const normalized = value?.trim().toLowerCase();
  return normalized ? normalized : undefined;
};

const isDocumentResourceType = (value?: string): value is DocumentResourceType =>
  value != null && DOCUMENT_RESOURCE_TYPES.has(value);

export const isOfficeResourceType = (value?: string): value is OfficeResourceType =>
  value != null && OFFICE_RESOURCE_TYPES.has(normalizeToken(value) ?? '');

export const normalizeResourceKind = (resourceType?: string): ResourceKind | undefined => {
  const normalized = normalizeToken(resourceType);
  if (!normalized) return undefined;

  if (normalized === RESOURCE_KIND.NOTE) return RESOURCE_KIND.NOTE;
  if (normalized === RESOURCE_KIND.DRAWIO) return RESOURCE_KIND.DRAWIO;
  if (normalized === RESOURCE_KIND.FILE) return RESOURCE_KIND.FILE;
  if (normalized === RESOURCE_KIND.SKILL) return RESOURCE_KIND.SKILL;
  if (normalized === RESOURCE_KIND.AGENT) return RESOURCE_KIND.AGENT;
  if (normalized === RESOURCE_KIND.QUESTIONNAIRE) return RESOURCE_KIND.QUESTIONNAIRE;
  if (normalized === RESOURCE_KIND.VIDEO) return RESOURCE_KIND.VIDEO;
  if (normalized === RESOURCE_KIND.HTML || normalized === 'single_html_page') {
    return RESOURCE_KIND.HTML;
  }

  if (isDocumentResourceType(normalized)) return RESOURCE_KIND.FILE;

  return undefined;
};

export const resolveResourceKind = (resourceType?: string): ResourceKind => {
  const normalizedType = normalizeResourceKind(resourceType);
  if (normalizedType) return normalizedType;
  return RESOURCE_KIND.FILE;
};

export const normalizeResourceViewer = (viewer?: string): ResourceViewer | undefined => {
  const normalized = normalizeToken(viewer);
  if (!normalized) return undefined;

  if (normalized === RESOURCE_VIEWER.OFFICE) return RESOURCE_VIEWER.OFFICE;
  if (
    normalized === 'pdf' ||
    normalized === 'pdfpreview' ||
    normalized === 'pdf-preview' ||
    normalized === 'pdf_preview'
  ) {
    return RESOURCE_VIEWER.PDF_PREVIEW;
  }
  if (normalized === RESOURCE_VIEWER.NOTE) return RESOURCE_VIEWER.NOTE;
  if (normalized === RESOURCE_VIEWER.DRAWIO) return RESOURCE_VIEWER.DRAWIO;
  if (normalized === RESOURCE_VIEWER.SKILL) return RESOURCE_VIEWER.SKILL;
  if (normalized === RESOURCE_VIEWER.AGENT) return RESOURCE_VIEWER.AGENT;
  if (normalized === RESOURCE_VIEWER.QUESTIONNAIRE) return RESOURCE_VIEWER.QUESTIONNAIRE;
  if (normalized === RESOURCE_VIEWER.VIDEO) return RESOURCE_VIEWER.VIDEO;
  if (normalized === RESOURCE_VIEWER.HTML || normalized === 'single_html_page') {
    return RESOURCE_VIEWER.HTML;
  }

  if (isOfficeResourceType(normalized)) return RESOURCE_VIEWER.OFFICE;

  return undefined;
};

export const resolveResourceViewer = ({
  resourceType,
  viewer,
}: ResourceViewerResolveParams): ResourceViewer | undefined => {
  const explicitViewer = normalizeResourceViewer(viewer);
  if (explicitViewer) return explicitViewer;

  const normalizedType = normalizeResourceKind(resourceType);
  if (normalizedType === RESOURCE_KIND.NOTE) return RESOURCE_VIEWER.NOTE;
  if (normalizedType === RESOURCE_KIND.DRAWIO) return RESOURCE_VIEWER.DRAWIO;
  if (normalizedType === RESOURCE_KIND.SKILL) return RESOURCE_VIEWER.SKILL;
  if (normalizedType === RESOURCE_KIND.AGENT) return RESOURCE_VIEWER.AGENT;
  if (normalizedType === RESOURCE_KIND.QUESTIONNAIRE) return RESOURCE_VIEWER.QUESTIONNAIRE;
  if (normalizedType === RESOURCE_KIND.HTML) return RESOURCE_VIEWER.HTML;
  if (normalizedType === RESOURCE_KIND.VIDEO) return RESOURCE_VIEWER.VIDEO;

  if (normalizedType !== RESOURCE_KIND.FILE) return undefined;

  const resourceTypeToken = normalizeToken(resourceType);

  if (resourceTypeToken === 'pdf') return RESOURCE_VIEWER.PDF_PREVIEW;
  // Office 资源默认使用 PDF 预览，仅在显式指定 viewer=office 时进入 ONLYOFFICE。
  if (isOfficeResourceType(resourceTypeToken)) return RESOURCE_VIEWER.PDF_PREVIEW;

  return undefined;
};

export const isResourceViewerCompatible = (
  resourceType?: ResourceKind,
  viewer?: ResourceViewer
): boolean => {
  if (!resourceType) return false;
  if (!viewer) return resourceType === RESOURCE_KIND.FILE;

  if (resourceType === RESOURCE_KIND.NOTE) return viewer === RESOURCE_VIEWER.NOTE;
  if (resourceType === RESOURCE_KIND.DRAWIO) return viewer === RESOURCE_VIEWER.DRAWIO;
  if (resourceType === RESOURCE_KIND.SKILL) return viewer === RESOURCE_VIEWER.SKILL;
  if (resourceType === RESOURCE_KIND.AGENT) return viewer === RESOURCE_VIEWER.AGENT;
  if (resourceType === RESOURCE_KIND.QUESTIONNAIRE) {
    return viewer === RESOURCE_VIEWER.QUESTIONNAIRE;
  }
  if (resourceType === RESOURCE_KIND.HTML) return viewer === RESOURCE_VIEWER.HTML;
  if (resourceType === RESOURCE_KIND.VIDEO) return viewer === RESOURCE_VIEWER.VIDEO;
  if (resourceType === RESOURCE_KIND.FILE) {
    return viewer === RESOURCE_VIEWER.PDF_PREVIEW || viewer === RESOURCE_VIEWER.OFFICE;
  }

  return false;
};

export interface ResourceEmbedFallbackProps {
  resourceId: string;
  resourceType: string;
  fallbackHref: string;
  collapsed: boolean;
  noteReadOnly: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  onRetry?: () => void;
}

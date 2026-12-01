import { Spin } from '@/components/base/Feedback';
import { resolveResourceEmbedViewKind } from '@/components/business/Resource/resourceEmbedCapabilities';

import type { ResourceEmbedAdapter } from './_common/resourceEmbed.type';
import styles from './_common/style.module.scss';
import { useResourceEmbedVisibility } from './_hooks/useResourceEmbedVisibility';
import DocumentResourceEmbedView from './_parts/DocumentResourceEmbedView';
import ResourceEmbedFallback from './_parts/ResourceEmbedFallback';
import VideoResourceEmbedView from './_parts/VideoResourceEmbedView';
import type { ResourceEmbedProps } from './index.type';

const RESOURCE_EMBED_ADAPTERS: readonly ResourceEmbedAdapter[] = [
  { kind: 'document', View: DocumentResourceEmbedView },
  { kind: 'video', View: VideoResourceEmbedView },
  // Questionnaire Service 与表单 View 就绪后在此注册，不修改笔记协议。
];

export default function ResourceEmbed(props: ResourceEmbedProps) {
  const { ref, visible } = useResourceEmbedVisibility();
  const viewKind = resolveResourceEmbedViewKind(props.resourceType);
  const adapter = viewKind
    ? RESOURCE_EMBED_ADAPTERS.find((candidate) => candidate.kind === viewKind)
    : undefined;

  if (!adapter) {
    return <ResourceEmbedFallback {...props} />;
  }

  if (!visible) {
    return (
      <div ref={ref} className={styles.root} contentEditable={false}>
        <div className={styles.loading} aria-busy="true">
          <Spin />
        </div>
      </div>
    );
  }

  const View = adapter.View;
  return (
    <div ref={ref} className={styles.viewRoot}>
      <View {...props} />
    </div>
  );
}

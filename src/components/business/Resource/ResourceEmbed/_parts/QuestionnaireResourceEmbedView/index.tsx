import { Spin } from '@/components/base/Feedback';
import QuestionnaireFilling from '@/components/business/Questionnaire/QuestionnaireFilling';
import { useQuestionnaireService, useResourceService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { useOpenResource } from '@/hooks/useOpenResource';

import styles from '../../_common/style.module.scss';
import ResourceEmbedFallback from '../ResourceEmbedFallback';
import ResourceEmbedHeader from '../ResourceEmbedHeader';
import type { QuestionnaireResourceEmbedViewProps } from './index.type';
import localStyles from './style.module.scss';

function normalizeResourceType(resourceType: string | undefined): string | undefined {
  return resourceType?.trim().toUpperCase() || undefined;
}

export default function QuestionnaireResourceEmbedView({
  resourceId,
  resourceType,
  fallbackHref,
  collapsed,
  noteReadOnly,
  onCollapsedChange,
}: QuestionnaireResourceEmbedViewProps) {
  const questionnaireService = useQuestionnaireService();
  const resourceService = useResourceService();
  const openResource = useOpenResource();
  const { data, error, loading, refresh } = useApi(
    async () => {
      const [submittedQuestionnaire, resourceInfo] = await Promise.all([
        questionnaireService.getSubmittedQuestionnaire(resourceId),
        resourceService.getResourceBaseInfo(resourceId),
      ]);
      if (submittedQuestionnaire) {
        return {
          definition: submittedQuestionnaire.definition,
          resourceInfo,
          restoredSubmission: submittedQuestionnaire,
        };
      }

      const definition = await questionnaireService.getQuestionnaireForFilling(resourceId);
      return { definition, resourceInfo, restoredSubmission: undefined };
    },
    {
      refreshDeps: [questionnaireService, resourceId, resourceService],
      showErrorToast: false,
    }
  );

  if (loading && !data) {
    return (
      <div className={styles.root} contentEditable={false}>
        <div className={styles.loading} aria-busy="true">
          <Spin />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <ResourceEmbedFallback
        resourceId={resourceId}
        resourceType={resourceType}
        fallbackHref={fallbackHref}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
        onRetry={refresh}
      />
    );
  }

  const resourceInfo = data.resourceInfo;
  const responseResourceType = normalizeResourceType(resourceInfo.resourceType);
  if (responseResourceType && responseResourceType !== resourceType) {
    return (
      <ResourceEmbedFallback
        resourceId={resourceId}
        resourceType={resourceType}
        fallbackHref={fallbackHref}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
      />
    );
  }

  return (
    <div className={styles.root} contentEditable={false} data-collapsed={collapsed}>
      <ResourceEmbedHeader
        resourceName={resourceInfo.resourceName}
        resourceType={resourceInfo.resourceType ?? resourceType}
        resourceIconType={resourceInfo.resourceIconType}
        collapsed={collapsed}
        noteReadOnly={noteReadOnly}
        onCollapsedChange={onCollapsedChange}
        onOpen={() =>
          openResource({
            resourceId,
            resourceType,
            resourceName: resourceInfo.resourceName,
          })
        }
      />
      <div className={styles.previewBody} hidden={collapsed}>
        <div className={localStyles.body}>
          <QuestionnaireFilling
            definition={data.definition}
            onRetry={refresh}
            resourceId={resourceId}
            resourceName={resourceInfo.resourceName}
            restoredSubmission={data.restoredSubmission}
            showTitle={false}
          />
        </div>
      </div>
    </div>
  );
}

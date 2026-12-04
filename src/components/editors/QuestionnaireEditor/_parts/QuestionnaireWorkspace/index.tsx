import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ResultState, Spin } from '@/components/base/Feedback';
import { useEditorSurface } from '@/components/editors/_context';
import EditorPresentationBinding from '@/components/editors/_runtime/EditorPresentationBinding';
import { useEditorLoadState } from '@/components/editors/_runtime/useEditorRuntime';
import type { EditorPresentation } from '@/components/editors/editor.type';
import { useQuestionnaireService, useResourceService } from '@/domains';
import { useApi } from '@/hooks/useApi';
import { parseErrorMessage } from '@/utils/error';

import { buildQuestionnaireRenderPages } from '../../_common/questionnaireModel';
import QuestionnaireForm from '../QuestionnaireForm';
import styles from './style.module.scss';

export default function QuestionnaireWorkspace() {
  const { t } = useTranslation('questionnaire');
  const { target } = useEditorSurface();
  const questionnaireService = useQuestionnaireService();
  const resourceService = useResourceService();
  const { data, loading, error, refresh } = useApi(
    async () => {
      const [submittedQuestionnaire, resourceInfo] = await Promise.all([
        questionnaireService.getSubmittedQuestionnaire(target.resourceId),
        resourceService.getResourceBaseInfo(target.resourceId),
      ]);
      if (submittedQuestionnaire) {
        return {
          definition: submittedQuestionnaire.definition,
          resourceInfo,
          restoredSubmission: submittedQuestionnaire,
        };
      }

      const definition = await questionnaireService.getQuestionnaireForFilling(target.resourceId);
      return { definition, resourceInfo, restoredSubmission: undefined };
    },
    { ready: Boolean(target.resourceId), refreshDeps: [target.resourceId] }
  );

  useEditorLoadState({ loading, error });

  const resourceName = data?.resourceInfo.resourceName ?? target.resourceName ?? t('fallbackName');
  const presentation: EditorPresentation = {
    header: {
      resource: {
        resourceId: target.resourceId,
        resourceName,
        resourceType: target.resourceType,
        resourceIconType: 'questionnaire',
        permissionResourceType: 'questionnaire',
        titleMeta:
          data?.definition.questionnaireType === 'EXAM' ? (
            <span className={styles.typeBadge}>{t('type.exam')}</span>
          ) : undefined,
      },
    },
  };

  const renderBody = () => {
    if (loading && !data) {
      return (
        <div className={styles.state} aria-busy="true" aria-live="polite">
          <Spin size="large" />
          <span>{t('loading')}</span>
        </div>
      );
    }
    if (error || !data) {
      return (
        <div className={styles.state}>
          <ResultState
            status="warning"
            title={t('loadFailed')}
            subTitle={error ? parseErrorMessage(error) : t('empty')}
            extra={
              <AppButton variant="secondary" onPress={refresh}>
                {t('retry')}
              </AppButton>
            }
          />
        </div>
      );
    }

    const renderResult = buildQuestionnaireRenderPages(data.definition);
    if (renderResult.blocker) {
      const blockerMessage =
        renderResult.blocker.code === 'hiddenRequired'
          ? t('blocked.hiddenRequired')
          : renderResult.blocker.code === 'invalidPage'
            ? t('blocked.invalidPage')
            : t('blocked.emptyDefinition');
      return (
        <div className={styles.state}>
          <ResultState
            status="warning"
            title={t('blocked.title')}
            subTitle={blockerMessage}
            extra={
              <AppButton variant="secondary" onPress={refresh}>
                {t('retry')}
              </AppButton>
            }
          />
        </div>
      );
    }

    return (
      <main className={styles.scroll}>
        <div className={styles.content}>
          <QuestionnaireForm
            definition={data.definition}
            pages={renderResult.pages}
            resourceName={resourceName}
            restoredSubmission={data.restoredSubmission}
          />
        </div>
      </main>
    );
  };

  return (
    <>
      <EditorPresentationBinding {...presentation} />
      <div className={styles.root}>{renderBody()}</div>
    </>
  );
}

import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';
import { ResultState } from '@/components/base/Feedback';

import {
  buildQuestionnaireRenderPages,
  getQuestionnairePageTitleId,
  getQuestionnaireTitleId,
} from './_common/questionnaireModel';
import { buildQuestionnaireAnswerReview } from './_common/questionnaireReview';
import { useQuestionnaireFormController } from './_hooks/useQuestionnaireFormController';
import QuestionnairePage from './_parts/QuestionnairePage';
import QuestionnaireResult from './_parts/QuestionnaireResult';
import type { QuestionnaireFillingProps } from './index.type';
import styles from './style.module.scss';

export default function QuestionnaireFilling({
  definition,
  onRetry,
  renderFrame,
  resourceId,
  resourceName,
  restoredSubmission,
  showTitle = true,
}: QuestionnaireFillingProps) {
  const { t } = useTranslation('questionnaire');
  const idPrefix = useId();
  const renderResult = buildQuestionnaireRenderPages(definition);
  const titleId = getQuestionnaireTitleId(idPrefix);
  const controller = useQuestionnaireFormController({
    definition,
    idPrefix,
    pages: renderResult.pages,
    resourceId,
    restoredSubmission,
  });
  const fillingState = {
    completed: controller.completed,
    dirty: controller.dirty,
    submitting: controller.submitting,
  };
  const renderContent = (content: ReactNode) =>
    renderFrame ? renderFrame(fillingState, content) : content;

  if (renderResult.blocker) {
    const blockerMessage =
      renderResult.blocker.code === 'hiddenRequired'
        ? t('blocked.hiddenRequired')
        : renderResult.blocker.code === 'invalidPage'
          ? t('blocked.invalidPage')
          : t('blocked.emptyDefinition');
    return renderContent(
      <div className={styles.blocked}>
        <ResultState
          status="warning"
          title={t('blocked.title')}
          subTitle={blockerMessage}
          extra={
            onRetry ? (
              <AppButton variant="secondary" onPress={onRetry}>
                {t('retry')}
              </AppButton>
            ) : undefined
          }
        />
      </div>
    );
  }

  if (controller.completed) {
    const review = controller.submissionResult
      ? buildQuestionnaireAnswerReview(
          renderResult.pages,
          controller.values,
          controller.submissionResult
        )
      : {
          questions: [],
          correctCount: 0,
          gradedQuestionCount: 0,
          ungradedQuestionCount: 0,
        };
    return renderContent(
      <QuestionnaireResult
        canRedo={controller.canRedo}
        idPrefix={idPrefix}
        onRedo={controller.handleRedo}
        resourceName={resourceName}
        review={review}
        showTitle={showTitle}
        titleId={titleId}
      />
    );
  }

  const currentPageTitleId = controller.currentPage
    ? getQuestionnairePageTitleId(controller.currentPage.id, idPrefix)
    : undefined;

  return renderContent(
    <form
      className={styles.form}
      aria-labelledby={titleId}
      noValidate
      onSubmit={(event) => event.preventDefault()}
    >
      <header className={styles.header}>
        <h1 id={titleId} className={showTitle ? undefined : styles.visuallyHidden}>
          {resourceName}
        </h1>
        {definition.description ? (
          <p className={styles.introduction}>{definition.description}</p>
        ) : null}
      </header>
      {controller.currentPage && currentPageTitleId ? (
        <QuestionnairePage
          idPrefix={idPrefix}
          page={controller.currentPage}
          titleId={currentPageTitleId}
          values={controller.values}
          errors={controller.errors}
          onChange={controller.handleChange}
          onBlur={controller.handleBlur}
        />
      ) : null}
      {controller.submitError ? (
        <p className={styles.submitError} role="alert">
          {controller.submitError}
        </p>
      ) : null}
      <footer className={styles.footer}>
        <p className={styles.progress}>
          {t('progress', {
            current: controller.currentPage?.pageNumber ?? 1,
            total: controller.pageCount,
          })}
        </p>
        <div className={styles.navigation}>
          <AppButton
            type="button"
            variant="secondary"
            isDisabled={controller.currentPageIndex === 0 || controller.submitting}
            onClick={controller.handlePrevious}
          >
            {t('actions.previous')}
          </AppButton>
          {controller.isLastPage ? (
            <AppButton
              type="button"
              variant="primary"
              isDisabled={controller.submitting}
              aria-busy={controller.submitting || undefined}
              onClick={() => controller.handleSubmit()}
            >
              {controller.submitting ? t('actions.submitting') : t('actions.submit')}
            </AppButton>
          ) : (
            <AppButton
              type="button"
              variant="primary"
              isDisabled={controller.submitting}
              onClick={controller.handleNext}
            >
              {t('actions.next')}
            </AppButton>
          )}
        </div>
      </footer>
    </form>
  );
}

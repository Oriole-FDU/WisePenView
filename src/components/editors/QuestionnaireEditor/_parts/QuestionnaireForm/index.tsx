import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { AppButton } from '@/components/base/Button';
import { APP_ROUTE_PATH } from '@/utils/navigation/appRoute';

import { useQuestionnaireFormController } from '../../_hooks/useQuestionnaireFormController';
import QuestionnairePage from '../QuestionnairePage';
import type { QuestionnaireFormProps } from './index.type';
import styles from './style.module.scss';

export default function QuestionnaireForm({
  definition,
  pages,
  resourceName,
}: QuestionnaireFormProps) {
  const { t } = useTranslation('questionnaire');
  const controller = useQuestionnaireFormController({ definition, pages, resourceName });

  if (controller.completed) {
    return (
      <div className={styles.completed} role="status">
        <div className={styles.completedCopy}>
          <h2 id="questionnaire-success-title" tabIndex={-1}>
            {t('success.title')}
          </h2>
          <p>{controller.completionMessage}</p>
        </div>
        <Link to={APP_ROUTE_PATH.DRIVE_PERSONAL}>
          <AppButton variant="primary">{t('success.backToDrive')}</AppButton>
        </Link>
      </div>
    );
  }

  return (
    <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
      {definition.description ? (
        <p className={styles.introduction}>{definition.description}</p>
      ) : null}
      {controller.currentPage ? (
        <QuestionnairePage
          page={controller.currentPage}
          pageCount={controller.pageCount}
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

import { useTranslation } from 'react-i18next';

import { AppButton } from '@/components/base/Button';

import styles from '../../_common/style.module.scss';
import ReviewQuestion from './_parts/ReviewQuestion';
import type { QuestionnaireResultProps } from './index.type';

export default function QuestionnaireResult({
  idPrefix,
  resourceName,
  review,
  canRedo,
  onRedo,
  showTitle = true,
  titleId,
}: QuestionnaireResultProps) {
  const { t } = useTranslation('questionnaire');
  const hasReview = review.questions.length > 0;
  const reviewTitleId = `${idPrefix}-review-title`;

  return (
    <article className={styles.result} aria-labelledby={titleId}>
      <h1 id={titleId} className={showTitle ? undefined : styles.visuallyHidden} tabIndex={-1}>
        {resourceName}
      </h1>

      {hasReview ? (
        <section className={styles.review} aria-labelledby={reviewTitleId}>
          <header className={styles.reviewHeader}>
            <h2 id={reviewTitleId}>{t('result.title')}</h2>
            {review.gradedQuestionCount > 0 ? (
              <p className={styles.summary}>
                {t('result.summary', {
                  correct: review.correctCount,
                  total: review.gradedQuestionCount,
                })}
              </p>
            ) : null}
          </header>
          {review.gradedQuestionCount > 0 && review.ungradedQuestionCount > 0 ? (
            <p className={styles.reviewNote}>
              {t('result.ungraded', { count: review.ungradedQuestionCount })}
            </p>
          ) : null}
          <ol className={styles.questionList}>
            {review.questions.map((question) => (
              <ReviewQuestion
                key={question.column.columnId}
                idPrefix={idPrefix}
                question={question}
              />
            ))}
          </ol>
        </section>
      ) : null}
      {canRedo ? (
        <footer className={styles.resultFooter}>
          <AppButton variant="primary" onPress={onRedo}>
            {t('result.redo')}
          </AppButton>
        </footer>
      ) : null}
    </article>
  );
}

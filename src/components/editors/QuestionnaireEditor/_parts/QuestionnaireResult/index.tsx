import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { AppButton } from '@/components/base/Button';
import { APP_ROUTE_PATH } from '@/utils/navigation/appRoute';

import styles from '../../_common/style.module.scss';
import ReviewQuestion from './_parts/ReviewQuestion';
import type { QuestionnaireResultProps } from './index.type';

export default function QuestionnaireResult({
  completionMessage,
  questionnaireType,
  review,
}: QuestionnaireResultProps) {
  const { t } = useTranslation('questionnaire');
  const hasReview = review.questions.length > 0;
  const completionTitle =
    questionnaireType === 'EXAM' ? t('success.examTitle') : t('success.title');

  return (
    <article className={styles.result} aria-labelledby="questionnaire-success-title">
      <header className={styles.completion} role="status">
        <h2 id="questionnaire-success-title" tabIndex={-1}>
          {completionTitle}
        </h2>
        <p>{completionMessage}</p>
      </header>

      {hasReview ? (
        <section className={styles.review} aria-labelledby="questionnaire-review-title">
          <header className={styles.reviewHeader}>
            <h2 id="questionnaire-review-title">{t('result.title')}</h2>
            <p className={styles.summary}>
              {t('result.summary', {
                correct: review.correctCount,
                total: review.questions.length,
              })}
            </p>
          </header>
          {review.ungradedQuestionCount > 0 ? (
            <p className={styles.reviewNote}>
              {t('result.ungraded', { count: review.ungradedQuestionCount })}
            </p>
          ) : null}
          <ol className={styles.questionList}>
            {review.questions.map((question) => (
              <ReviewQuestion key={question.column.columnId} question={question} />
            ))}
          </ol>
        </section>
      ) : null}

      <footer className={styles.footer}>
        <Link to={APP_ROUTE_PATH.DRIVE_PERSONAL}>
          <AppButton variant="primary">{t('success.backToDrive')}</AppButton>
        </Link>
      </footer>
    </article>
  );
}

import { useTranslation } from 'react-i18next';

import QuestionnaireQuestion from '../QuestionnaireQuestion';
import type { QuestionnairePageProps } from './index.type';
import styles from './style.module.scss';

export default function QuestionnairePage({
  page,
  values,
  errors,
  onChange,
  onBlur,
}: QuestionnairePageProps) {
  const { t } = useTranslation('questionnaire');
  const title = page.title?.trim();
  const hasHeader = Boolean(title || page.description);

  return (
    <section className={styles.page} aria-labelledby={`${page.id}-title`}>
      {hasHeader ? (
        <header className={styles.header}>
          <h2 id={`${page.id}-title`} tabIndex={-1}>
            {title || t('pageFallback', { index: page.pageNumber })}
          </h2>
          {page.description ? <p className={styles.description}>{page.description}</p> : null}
        </header>
      ) : (
        <h2 id={`${page.id}-title`} tabIndex={-1}>
          <span className={styles.screenReaderOnly}>
            {t('pageFallback', { index: page.pageNumber })}
          </span>
        </h2>
      )}
      <div className={styles.questions}>
        {page.questions.map(({ column, questionNumber }) => (
          <QuestionnaireQuestion
            key={column.columnId}
            column={column}
            questionNumber={questionNumber}
            value={values[column.columnId]}
            errorMessage={errors[column.columnId]}
            onChange={(value) => onChange(column.columnId, value)}
            onBlur={() => onBlur(column.columnId)}
          />
        ))}
      </div>
    </section>
  );
}

import { useTranslation } from 'react-i18next';

import QuestionnaireQuestion from '../QuestionnaireQuestion';
import type { QuestionnairePageProps } from './index.type';
import styles from './style.module.scss';

export default function QuestionnairePage({
  idPrefix,
  page,
  titleId,
  values,
  errors,
  onChange,
  onBlur,
}: QuestionnairePageProps) {
  const { t } = useTranslation('questionnaire');
  const title = page.title || t('pageFallback', { index: page.pageNumber });

  return (
    <section className={styles.page} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} tabIndex={-1}>
          {title}
        </h2>
        {page.description ? <p className={styles.description}>{page.description}</p> : null}
      </header>
      <div className={styles.questions}>
        {page.questions.map(({ column, questionNumber }) => (
          <QuestionnaireQuestion
            key={column.columnId}
            column={column}
            idPrefix={idPrefix}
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

import { useTranslation } from 'react-i18next';

import { getQuestionnaireReviewQuestionTitleId } from '../../../../_common/questionnaireModel';
import type { QuestionnaireAnswerReviewQuestion } from '../../../../_common/questionnaireReview';
import styles from '../../../../_common/style.module.scss';
import AnswerSummary from '../AnswerSummary';
import ReviewOptions from '../ReviewOptions';
import type { ReviewQuestionProps } from './index.type';

function getQuestionTypeLabel(
  question: QuestionnaireAnswerReviewQuestion,
  t: (key: string) => string
): string {
  switch (question.column.type) {
    case 'TEXT':
      return t('questionType.text');
    case 'CHOICE':
      return question.column.multiple
        ? t('questionType.multipleChoice')
        : t('questionType.singleChoice');
    case 'NUMBER':
      return t('questionType.number');
    case 'DATETIME':
      return t('questionType.datetime');
    case 'BOOLEAN':
      return t('questionType.boolean');
    case 'RESOURCE':
      return t('questionType.resource');
  }
}

export default function ReviewQuestion({ idPrefix, question }: ReviewQuestionProps) {
  const { t } = useTranslation('questionnaire');
  const questionText =
    question.column.name?.trim() || t('fallbackQuestion', { index: question.questionNumber });
  const typeLabel = getQuestionTypeLabel(question, t);
  const titleId = getQuestionnaireReviewQuestionTitleId(question.column.columnId, idPrefix);

  return (
    <li className={styles.question}>
      <div className={styles.questionHeader}>
        <div className={styles.questionCopy}>
          <p className={styles.meta}>
            {t('questionMeta', { index: question.questionNumber, type: typeLabel })}
          </p>
          <h3 id={titleId}>{questionText}</h3>
        </div>
        {question.isCorrect !== undefined ? (
          <span className={styles.status} data-correct={question.isCorrect}>
            {question.isCorrect ? t('result.correct') : t('result.incorrect')}
          </span>
        ) : null}
      </div>

      {question.column.type === 'CHOICE' || question.column.type === 'BOOLEAN' ? (
        <ReviewOptions question={question} />
      ) : null}
      <AnswerSummary question={question} />

      {question.explanation ? (
        <p className={styles.explanation}>
          <strong>{t('result.explanation')}</strong>
          {question.explanation}
        </p>
      ) : null}
    </li>
  );
}

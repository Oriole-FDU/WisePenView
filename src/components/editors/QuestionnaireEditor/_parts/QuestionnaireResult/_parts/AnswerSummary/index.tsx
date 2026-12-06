import { useTranslation } from 'react-i18next';

import { getChoiceOptionLetter } from '../../../../_common/questionnaireModel';
import styles from '../../../../_common/style.module.scss';
import type { AnswerSummaryProps } from './index.type';

interface AnswerToken {
  content: string;
  id: string;
  letter: string;
}

type AnswerTone = 'correct' | 'incorrect' | undefined;

function getAnswerTokens(
  question: AnswerSummaryProps['question'],
  answerIds: string[],
  t: (key: string) => string
): AnswerToken[] {
  const column = question.column;
  if (column.type === 'CHOICE') {
    return answerIds.flatMap((optionId) => {
      const optionIndex = column.options.findIndex((option) => option.optionId === optionId);
      const option = column.options[optionIndex];
      if (!option || optionIndex < 0) return [];
      return [
        {
          id: optionId,
          letter: getChoiceOptionLetter(optionIndex),
          content: option.content || option.optionId,
        },
      ];
    });
  }
  if (column.type !== 'BOOLEAN') return [];

  return answerIds.flatMap((answerId) => {
    if (answerId === 'true') {
      return [
        {
          id: answerId,
          letter: 'A',
          content: column.trueLabel?.trim() || t('boolean.true'),
        },
      ];
    }
    if (answerId === 'false') {
      return [
        {
          id: answerId,
          letter: 'B',
          content: column.falseLabel?.trim() || t('boolean.false'),
        },
      ];
    }
    return [];
  });
}

function renderAnswerValue(
  question: AnswerSummaryProps['question'],
  answerIds: string[],
  tone: AnswerTone,
  t: (key: string) => string
) {
  const tokens = getAnswerTokens(question, answerIds, t);
  if (tokens.length === 0) {
    return <span className={styles.emptyAnswer}>{t('result.noAnswer')}</span>;
  }
  return (
    <span className={styles.answerTokens}>
      {tokens.map((token) => (
        <span
          key={token.id}
          className={styles.answerToken}
          data-tone={tone}
          aria-label={`${token.letter}. ${token.content}`}
        >
          <span className={styles.answerLetter}>{token.letter}</span>
        </span>
      ))}
    </span>
  );
}

function renderUserAnswer(question: AnswerSummaryProps['question'], t: (key: string) => string) {
  const column = question.column;
  if (column.type === 'CHOICE' || column.type === 'BOOLEAN') {
    const tone: AnswerTone =
      question.isCorrect === undefined ? undefined : question.isCorrect ? 'correct' : 'incorrect';
    return renderAnswerValue(question, question.userAnswerIds, tone, t);
  }

  const value = question.userAnswer;
  if (
    value === undefined ||
    (typeof value === 'string' && value.trim().length === 0) ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return <span className={styles.emptyAnswer}>{t('result.noAnswer')}</span>;
  }

  const text =
    column.type === 'DATETIME' && typeof value === 'string'
      ? value.replace('T', ' ')
      : Array.isArray(value)
        ? value.join('、')
        : String(value);
  return <span className={styles.answerValue}>{text}</span>;
}

export default function AnswerSummary({ question }: AnswerSummaryProps) {
  const { t } = useTranslation('questionnaire');
  const hasCorrectAnswer = question.correctAnswerIds.length > 0;
  return (
    <dl className={styles.answerRows}>
      <div className={styles.answerRow}>
        <dt>{t('result.yourAnswer')}</dt>
        <dd>{renderUserAnswer(question, t)}</dd>
      </div>
      {hasCorrectAnswer ? (
        <div className={styles.answerRow}>
          <dt>{t('result.correctAnswer')}</dt>
          <dd>{renderAnswerValue(question, question.correctAnswerIds, 'correct', t)}</dd>
        </div>
      ) : null}
    </dl>
  );
}

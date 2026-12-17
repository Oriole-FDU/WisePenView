import { useTranslation } from 'react-i18next';

import { getChoiceOptionLetter } from '../../../../_common/questionnaireModel';
import styles from '../../../../_common/style.module.scss';
import type { ReviewOptionsProps } from './index.type';

interface ReviewOption {
  content: string;
  id: string;
  isImage?: boolean;
  letter: string;
}

function getReviewOptions(
  column: Extract<ReviewOptionsProps['question']['column'], { type: 'CHOICE' | 'BOOLEAN' }>,
  t: (key: string) => string
): ReviewOption[] {
  if (column.type === 'CHOICE') {
    return column.options.map((option, index) => ({
      id: option.optionId,
      letter: getChoiceOptionLetter(index),
      content: option.content || option.optionId,
      isImage: option.isImage,
    }));
  }

  return [
    { id: 'true', letter: 'A', content: column.trueLabel?.trim() || t('boolean.true') },
    { id: 'false', letter: 'B', content: column.falseLabel?.trim() || t('boolean.false') },
  ];
}

export default function ReviewOptions({ question }: ReviewOptionsProps) {
  const { t } = useTranslation('questionnaire');
  const column = question.column;
  if (column.type !== 'CHOICE' && column.type !== 'BOOLEAN') return null;

  const userAnswerIds = new Set(question.userAnswerIds);
  const options = getReviewOptions(column, t);

  return (
    <ul className={styles.optionList}>
      {options.map((option) => {
        const selected = userAnswerIds.has(option.id);
        const tone =
          selected && question.isCorrect !== undefined
            ? question.isCorrect
              ? 'correct'
              : 'incorrect'
            : undefined;
        return (
          <li
            key={option.id}
            className={styles.option}
            aria-label={`${option.letter}. ${option.content}${selected ? `，${t('result.yourAnswer')}` : ''}`}
          >
            <span
              className={styles.optionMark}
              data-selected={selected}
              data-tone={tone}
              aria-hidden="true"
            >
              {option.letter}
            </span>
            <span className={styles.optionContent}>
              {option.isImage ? (
                <img className={styles.optionImage} src={option.content} alt={option.content} />
              ) : (
                option.content
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

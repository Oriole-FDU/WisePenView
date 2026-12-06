import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/_shadcn/checkbox';
import { Fieldset, FormField, Input, TextArea } from '@/components/base/Input';

import {
  getChoiceOptionLetter,
  getQuestionColumnFieldId,
  normalizeLocalDateTime,
} from '../../_common/questionnaireModel';
import type { QuestionnaireQuestionProps } from './index.type';
import styles from './style.module.scss';

function getNumberStep(scale?: number): string {
  if (scale == null || scale <= 0) return '1';
  return `0.${'0'.repeat(scale - 1)}1`;
}

function QuestionnaireQuestion({
  column,
  idPrefix,
  questionNumber,
  value,
  errorMessage,
  onChange,
  onBlur,
}: QuestionnaireQuestionProps) {
  const { t } = useTranslation('questionnaire');
  const questionText = column.name?.trim() || t('fallbackQuestion', { index: questionNumber });
  const fieldId = getQuestionColumnFieldId(column.columnId, idPrefix);
  const errorId = `${fieldId}-error`;
  const description = column.description?.trim();
  const textFieldValue = typeof value === 'string' ? value : undefined;

  const questionType = (() => {
    switch (column.type) {
      case 'TEXT':
        return t('questionType.text');
      case 'CHOICE':
        return column.multiple ? t('questionType.multipleChoice') : t('questionType.singleChoice');
      case 'NUMBER':
        return t('questionType.number');
      case 'DATETIME':
        return t('questionType.datetime');
      case 'BOOLEAN':
        return t('questionType.boolean');
      case 'RESOURCE':
        return t('questionType.resource');
    }
  })();

  const labelNode = (
    <span className={styles.heading}>
      <span className={styles.meta}>
        <span>{t('questionMeta', { index: questionNumber, type: questionType })}</span>
        {column.required ? (
          <span className={styles.requiredMark} aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      <span className={styles.questionText}>{questionText}</span>
      {description ? <span className={styles.description}>{description}</span> : null}
    </span>
  );

  const renderControl = () => {
    switch (column.type) {
      case 'TEXT':
        return (
          <TextArea
            id={fieldId}
            rows={4}
            minLength={column.minLength}
            maxLength={column.maxLength}
            onBlur={onBlur}
          />
        );
      case 'NUMBER':
        return (
          <Input
            id={fieldId}
            type="number"
            inputMode="decimal"
            min={column.min}
            max={column.max}
            step={getNumberStep(column.scale)}
            onBlur={onBlur}
          />
        );
      case 'DATETIME':
        return (
          <Input
            id={fieldId}
            type="datetime-local"
            min={normalizeLocalDateTime(column.min) || undefined}
            max={normalizeLocalDateTime(column.max) || undefined}
            onBlur={onBlur}
          />
        );
      case 'BOOLEAN': {
        const trueLabel = column.trueLabel?.trim() || t('boolean.true');
        const falseLabel = column.falseLabel?.trim() || t('boolean.false');
        const options = [
          { label: trueLabel, value: true },
          { label: falseLabel, value: false },
        ] as const;
        return (
          <RadioGroupPrimitive
            id={fieldId}
            className={styles.optionList}
            value={typeof value === 'boolean' ? String(value) : undefined}
            aria-label={questionText}
            aria-required={column.required || undefined}
            aria-invalid={Boolean(errorMessage) || undefined}
            aria-describedby={errorMessage ? errorId : undefined}
            tabIndex={-1}
            onValueChange={(nextValue) => {
              if (nextValue === 'true') onChange(true);
              if (nextValue === 'false') onChange(false);
            }}
          >
            {options.map((option, optionIndex) => {
              const optionLetter = getChoiceOptionLetter(optionIndex);
              return (
                <RadioPrimitive.Root
                  key={String(option.value)}
                  value={String(option.value)}
                  className={styles.optionControl}
                  aria-label={`${optionLetter}. ${option.label}`}
                  onBlur={onBlur}
                >
                  <span className={styles.optionMark} aria-hidden="true">
                    {optionLetter}
                  </span>
                  <span className={styles.optionContent}>{option.label}</span>
                </RadioPrimitive.Root>
              );
            })}
          </RadioGroupPrimitive>
        );
      }
      case 'CHOICE': {
        const selectedIds = column.multiple
          ? Array.isArray(value)
            ? value
            : []
          : typeof value === 'string'
            ? [value]
            : [];
        const atMax =
          column.multiple &&
          column.maxSelections != null &&
          selectedIds.length >= column.maxSelections;

        if (!column.multiple) {
          return (
            <RadioGroupPrimitive
              id={fieldId}
              className={styles.optionList}
              value={typeof value === 'string' ? value : undefined}
              aria-label={questionText}
              aria-required={column.required || undefined}
              aria-invalid={Boolean(errorMessage) || undefined}
              aria-describedby={errorMessage ? errorId : undefined}
              tabIndex={-1}
              onValueChange={onChange}
            >
              {column.options.map((option, optionIndex) => {
                const optionLetter = getChoiceOptionLetter(optionIndex);
                const optionText = option.content || option.optionId;
                return (
                  <RadioPrimitive.Root
                    key={option.optionId}
                    value={option.optionId}
                    className={styles.optionControl}
                    aria-label={`${optionLetter}. ${optionText}`}
                    onBlur={onBlur}
                  >
                    <span className={styles.optionMark} aria-hidden="true">
                      {optionLetter}
                    </span>
                    <span className={styles.optionContent}>
                      {option.isImage && option.content ? (
                        <img
                          className={styles.optionImage}
                          src={option.content}
                          alt={option.content}
                          loading="lazy"
                        />
                      ) : (
                        optionText
                      )}
                    </span>
                  </RadioPrimitive.Root>
                );
              })}
            </RadioGroupPrimitive>
          );
        }

        return (
          <div
            id={fieldId}
            className={styles.optionList}
            role="group"
            aria-label={questionText}
            aria-required={column.required || undefined}
            aria-invalid={Boolean(errorMessage) || undefined}
            aria-describedby={errorMessage ? errorId : undefined}
            tabIndex={-1}
          >
            {column.options.map((option, optionIndex) => {
              const selected = selectedIds.includes(option.optionId);
              const disabled = !selected && atMax;
              const optionLetter = getChoiceOptionLetter(optionIndex);
              const optionText = option.content || option.optionId;
              return (
                <Checkbox.Root
                  key={option.optionId}
                  className={styles.optionControl}
                  checked={selected}
                  disabled={disabled}
                  aria-label={`${optionLetter}. ${optionText}`}
                  onBlur={onBlur}
                  onCheckedChange={(checked) => {
                    const nextIds = checked
                      ? [...selectedIds, option.optionId]
                      : selectedIds.filter((id) => id !== option.optionId);
                    onChange(nextIds);
                  }}
                >
                  <span className={styles.optionMark} aria-hidden="true">
                    {optionLetter}
                  </span>
                  <span className={styles.optionContent}>
                    {option.isImage && option.content ? (
                      <img
                        className={styles.optionImage}
                        src={option.content}
                        alt={option.content}
                        loading="lazy"
                      />
                    ) : (
                      optionText
                    )}
                  </span>
                </Checkbox.Root>
              );
            })}
          </div>
        );
      }
      case 'RESOURCE':
        return (
          <p
            id={fieldId}
            className={styles.unsupported}
            aria-invalid={Boolean(errorMessage) || undefined}
            aria-describedby={errorMessage ? errorId : undefined}
            tabIndex={-1}
          >
            {t('resource.unsupported')}
          </p>
        );
    }
  };

  if (column.type === 'CHOICE' || column.type === 'BOOLEAN' || column.type === 'RESOURCE') {
    return (
      <Fieldset className={styles.field}>
        <Fieldset.Legend className={styles.legend}>{labelNode}</Fieldset.Legend>
        <Fieldset.Group className={styles.controlGroup}>{renderControl()}</Fieldset.Group>
        {errorMessage ? (
          <p id={errorId} className={styles.error} role="alert">
            {errorMessage}
          </p>
        ) : null}
      </Fieldset>
    );
  }

  return (
    <FormField
      className={styles.field}
      label={labelNode}
      errorMessage={errorMessage}
      isRequired={column.required}
      value={textFieldValue}
      onChange={
        typeof value === 'string' || value === undefined
          ? (nextValue) => onChange(nextValue)
          : undefined
      }
    >
      {renderControl()}
    </FormField>
  );
}

export default QuestionnaireQuestion;

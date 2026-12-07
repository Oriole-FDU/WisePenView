import type {
  QuestionnaireAnswerValue,
  QuestionnaireAnswerValues,
  QuestionnaireColumn,
  QuestionnaireDefinition,
} from '@/domains/Questionnaire';

export type QuestionnaireFormValue = QuestionnaireAnswerValue | undefined;
export type QuestionnaireFormValues = Record<string, QuestionnaireFormValue>;

export interface QuestionnaireRenderQuestion {
  column: QuestionnaireColumn;
  questionNumber: number;
}

export interface QuestionnaireRenderPage {
  id: string;
  pageNumber: number;
  title?: string;
  description?: string;
  questions: QuestionnaireRenderQuestion[];
}

export type QuestionnaireValidationIssue =
  | { code: 'required' }
  | { code: 'minLength'; value: number }
  | { code: 'maxLength'; value: number }
  | { code: 'numberInvalid' }
  | { code: 'numberMin'; value: string }
  | { code: 'numberMax'; value: string }
  | { code: 'numberScale'; value: number }
  | { code: 'selectionsMin'; value: number }
  | { code: 'selectionsMax'; value: number }
  | { code: 'choiceInvalid' }
  | { code: 'dateInvalid' }
  | { code: 'dateMin' }
  | { code: 'dateMax' }
  | { code: 'resourceUnsupported' };

export type QuestionnaireDefinitionBlocker =
  { code: 'emptyDefinition' } | { code: 'invalidPage' } | { code: 'hiddenRequired' };

const DECIMAL_PATTERN = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function expandExponentialDecimal(decimal: string): string {
  const match = /^(-?)(\d+)(?:\.(\d*))?[eE]([+-]?\d+)$/.exec(decimal.trim());
  if (!match) return decimal.trim();
  const [, sign = '', rawInteger = '0', rawFraction = '', rawExponent = '0'] = match;
  const exponent = Number.parseInt(rawExponent, 10);
  const digits = `${rawInteger}${rawFraction}`;
  const decimalIndex = rawInteger.length + exponent;
  if (decimalIndex <= 0) return `${sign}0.${'0'.repeat(-decimalIndex)}${digits}`;
  if (decimalIndex >= digits.length) {
    return `${sign}${digits}${'0'.repeat(decimalIndex - digits.length)}`;
  }
  return `${sign}${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
}

function normalizeDecimalInput(value: number | string): string {
  const expanded = expandExponentialDecimal(String(value));
  const normalized = normalizeDecimal(expanded);
  const unsigned = `${normalized.integer}${normalized.fraction ? `.${normalized.fraction}` : ''}`;
  return normalized.negative ? `-${unsigned}` : unsigned;
}

export function getQuestionnaireTitleId(idPrefix: string): string {
  return `${idPrefix}-title`;
}

export function getQuestionColumnFieldId(columnId: string, idPrefix?: string): string {
  const fieldId = `questionnaire-field-${encodeURIComponent(columnId)}`;
  return idPrefix ? `${idPrefix}-${fieldId}` : fieldId;
}

export function getQuestionnairePageTitleId(pageId: string, idPrefix?: string): string {
  const titleId = `${pageId}-title`;
  return idPrefix ? `${idPrefix}-${titleId}` : titleId;
}

export function getQuestionnaireReviewQuestionTitleId(columnId: string, idPrefix?: string): string {
  const titleId = `questionnaire-review-${encodeURIComponent(columnId)}`;
  return idPrefix ? `${idPrefix}-${titleId}` : titleId;
}

export function getChoiceOptionLetter(index: number): string {
  let value = index + 1;
  let label = '';
  while (value > 0) {
    value -= 1;
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26);
  }
  return label;
}

export function normalizeLocalDateTime(value?: number): string {
  if (value == null) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function normalizeDefaultFormValue(column: QuestionnaireColumn): QuestionnaireFormValue {
  const value = column.defaultValue;
  switch (column.type) {
    case 'TEXT':
      return typeof value === 'string' ? value : undefined;
    case 'NUMBER':
      return typeof value === 'number' || typeof value === 'string'
        ? normalizeDecimalInput(value)
        : undefined;
    case 'DATETIME':
      if (typeof value === 'number') return normalizeLocalDateTime(value);
      if (typeof value === 'string') {
        const timestamp = new Date(value).getTime();
        return Number.isSafeInteger(timestamp)
          ? normalizeLocalDateTime(timestamp)
          : value.slice(0, 16);
      }
      return undefined;
    case 'BOOLEAN':
      return typeof value === 'boolean' ? value : undefined;
    case 'CHOICE':
      if (column.multiple) {
        return Array.isArray(value)
          ? value.filter((item): item is string => typeof item === 'string')
          : undefined;
      }
      return typeof value === 'string' ? value : undefined;
  }
}

export function buildInitialQuestionnaireValues(
  definition: QuestionnaireDefinition
): QuestionnaireFormValues {
  return Object.fromEntries(
    definition.columns.map((column) => [column.columnId, normalizeDefaultFormValue(column)])
  );
}

export function isQuestionnaireValueEmpty(value: QuestionnaireFormValue): boolean {
  return (
    value === undefined ||
    (typeof value === 'string' && value.trim().length === 0) ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function areQuestionnaireValuesEqual(
  left: QuestionnaireFormValues,
  right: QuestionnaireFormValues
): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    const leftValue = left[key];
    const rightValue = right[key];
    if (Array.isArray(leftValue) && Array.isArray(rightValue)) {
      if (
        leftValue.length !== rightValue.length ||
        leftValue.some((value, index) => value !== rightValue[index])
      ) {
        return false;
      }
      continue;
    }
    if (leftValue !== rightValue) return false;
  }
  return true;
}

function normalizeDecimal(decimal: string) {
  const expanded = expandExponentialDecimal(decimal);
  const negative = expanded.startsWith('-');
  const unsigned = negative ? expanded.slice(1) : expanded;
  const [rawInteger = '0', rawFraction = ''] = unsigned.split('.');
  const integer = (rawInteger || '0').replace(/^0+(?=\d)/, '');
  const fraction = rawFraction.replace(/0+$/, '');
  return {
    negative: negative && (integer !== '0' || fraction.length > 0),
    integer,
    fraction,
  };
}

function comparePositiveDecimals(left: string, right: string): number {
  const normalizedLeft = normalizeDecimal(left);
  const normalizedRight = normalizeDecimal(right);
  if (normalizedLeft.integer.length !== normalizedRight.integer.length) {
    return normalizedLeft.integer.length - normalizedRight.integer.length;
  }
  if (normalizedLeft.integer !== normalizedRight.integer) {
    return normalizedLeft.integer < normalizedRight.integer ? -1 : 1;
  }
  const scale = Math.max(normalizedLeft.fraction.length, normalizedRight.fraction.length);
  const leftFraction = normalizedLeft.fraction.padEnd(scale, '0');
  const rightFraction = normalizedRight.fraction.padEnd(scale, '0');
  if (leftFraction === rightFraction) return 0;
  return leftFraction < rightFraction ? -1 : 1;
}

function compareDecimals(left: string, right: string): number {
  const normalizedLeft = normalizeDecimal(left);
  const normalizedRight = normalizeDecimal(right);
  if (normalizedLeft.negative !== normalizedRight.negative) {
    return normalizedLeft.negative ? -1 : 1;
  }
  const comparison = comparePositiveDecimals(
    `${normalizedLeft.integer}.${normalizedLeft.fraction}`,
    `${normalizedRight.integer}.${normalizedRight.fraction}`
  );
  return normalizedLeft.negative ? -comparison : comparison;
}

export function validateQuestionnaireAnswer(
  column: QuestionnaireColumn,
  value: QuestionnaireFormValue
): QuestionnaireValidationIssue | undefined {
  if (column.type === 'RESOURCE') {
    return column.required ? { code: 'resourceUnsupported' } : undefined;
  }
  if (isQuestionnaireValueEmpty(value)) {
    return column.required ? { code: 'required' } : undefined;
  }

  switch (column.type) {
    case 'TEXT': {
      if (typeof value !== 'string') return { code: 'required' };
      if (column.minLength != null && value.length < column.minLength) {
        return { code: 'minLength', value: column.minLength };
      }
      if (column.maxLength != null && value.length > column.maxLength) {
        return { code: 'maxLength', value: column.maxLength };
      }
      return undefined;
    }
    case 'NUMBER': {
      if (typeof value !== 'string' || !DECIMAL_PATTERN.test(value)) {
        return { code: 'numberInvalid' };
      }
      if (column.min != null && compareDecimals(value, column.min) < 0) {
        return { code: 'numberMin', value: column.min };
      }
      if (column.max != null && compareDecimals(value, column.max) > 0) {
        return { code: 'numberMax', value: column.max };
      }
      const fractionLength = normalizeDecimal(value).fraction.length;
      if (column.scale != null && fractionLength > column.scale) {
        return { code: 'numberScale', value: column.scale };
      }
      return undefined;
    }
    case 'DATETIME': {
      if (typeof value !== 'string' || !value) return { code: 'dateInvalid' };
      const timestamp = new Date(value).getTime();
      if (!Number.isSafeInteger(timestamp)) return { code: 'dateInvalid' };
      if (column.min != null && timestamp < column.min) return { code: 'dateMin' };
      if (column.max != null && timestamp > column.max) return { code: 'dateMax' };
      return undefined;
    }
    case 'BOOLEAN':
      return typeof value === 'boolean' ? undefined : { code: 'required' };
    case 'CHOICE': {
      const optionIds = new Set(column.options.map((option) => option.optionId));
      if (column.multiple) {
        if (!Array.isArray(value)) return { code: 'choiceInvalid' };
        if (new Set(value).size !== value.length) return { code: 'choiceInvalid' };
        if (value.some((item) => !optionIds.has(item))) return { code: 'choiceInvalid' };
        if (column.minSelections != null && value.length < column.minSelections) {
          return { code: 'selectionsMin', value: column.minSelections };
        }
        if (column.maxSelections != null && value.length > column.maxSelections) {
          return { code: 'selectionsMax', value: column.maxSelections };
        }
        return undefined;
      }
      return typeof value === 'string' && optionIds.has(value)
        ? undefined
        : { code: 'choiceInvalid' };
    }
  }
}

export function formatQuestionnaireValidationIssue(
  issue: QuestionnaireValidationIssue,
  t: (key: string, options?: Record<string, unknown>) => string
): string {
  switch (issue.code) {
    case 'required':
      return t('validation.required');
    case 'minLength':
      return t('validation.minLength', { count: issue.value });
    case 'maxLength':
      return t('validation.maxLength', { count: issue.value });
    case 'numberInvalid':
      return t('validation.numberInvalid');
    case 'numberMin':
      return t('validation.numberMin', { value: issue.value });
    case 'numberMax':
      return t('validation.numberMax', { value: issue.value });
    case 'numberScale':
      return t('validation.numberScale', { count: issue.value });
    case 'selectionsMin':
      return t('validation.selectionsMin', { count: issue.value });
    case 'selectionsMax':
      return t('validation.selectionsMax', { count: issue.value });
    case 'choiceInvalid':
      return t('validation.choiceInvalid');
    case 'dateInvalid':
      return t('validation.dateInvalid');
    case 'dateMin':
      return t('validation.dateMin');
    case 'dateMax':
      return t('validation.dateMax');
    case 'resourceUnsupported':
      return t('validation.resourceUnsupported');
  }
}

function hasHiddenRequiredColumn(
  columns: QuestionnaireColumn[],
  visibleColumnIds: Set<string>
): boolean {
  return columns.some((column) => column.required && !visibleColumnIds.has(column.columnId));
}

export function buildQuestionnaireRenderPages(definition: QuestionnaireDefinition): {
  pages: QuestionnaireRenderPage[];
  blocker?: QuestionnaireDefinitionBlocker;
} {
  if (definition.columns.length === 0) {
    return { pages: [], blocker: { code: 'emptyDefinition' } };
  }

  const columnById = new Map(
    definition.columns.map((column) => [column.columnId, column] as const)
  );
  const hiddenColumnIds = new Set<string>();
  definition.pages.forEach((page) => {
    page.items.forEach((item) => {
      if (item.hidden) hiddenColumnIds.add(item.columnId);
    });
  });

  const visibleReferenceIds = new Set<string>();
  let invalidPage = false;
  const sortedPages = definition.pages.toSorted(
    (left, right) =>
      (left.index ?? Number.MAX_SAFE_INTEGER) - (right.index ?? Number.MAX_SAFE_INTEGER)
  );
  let nextQuestionNumber = 1;
  let nextPageNumber = 1;
  const pages: QuestionnaireRenderPage[] = sortedPages.map((page, pageIndex) => {
    if (page.restartQuestionNumbering) nextQuestionNumber = 1;
    const questions: QuestionnaireRenderQuestion[] = [];
    page.items
      .toSorted(
        (left, right) =>
          (left.index ?? Number.MAX_SAFE_INTEGER) - (right.index ?? Number.MAX_SAFE_INTEGER)
      )
      .forEach((item) => {
        const column = columnById.get(item.columnId);
        if (!column) {
          invalidPage = true;
          return;
        }
        if (item.hidden) return;
        if (visibleReferenceIds.has(item.columnId)) {
          invalidPage = true;
          return;
        }
        visibleReferenceIds.add(item.columnId);
        const questionNumber = item.index ?? nextQuestionNumber;
        questions.push({ column, questionNumber });
        nextQuestionNumber = questionNumber + 1;
      });
    const pageNumber = page.index ?? nextPageNumber;
    nextPageNumber = Math.max(nextPageNumber, pageNumber) + 1;
    return {
      id: `questionnaire-page-${pageIndex}`,
      pageNumber,
      title: page.title?.trim() || undefined,
      description: page.description?.trim() || undefined,
      questions,
    };
  });

  const unlistedColumns = definition.columns.filter(
    (column) => !visibleReferenceIds.has(column.columnId) && !hiddenColumnIds.has(column.columnId)
  );
  if (unlistedColumns.length > 0) {
    pages.push({
      id: `questionnaire-page-${pages.length}`,
      pageNumber: Math.max(nextPageNumber - 1, pages.length) + 1,
      questions: unlistedColumns.map((column) => {
        const questionNumber = nextQuestionNumber;
        nextQuestionNumber += 1;
        return { column, questionNumber };
      }),
    });
  }

  const filteredPages = pages.filter((page) => page.questions.length > 0);
  const visibleColumnIds = new Set(
    filteredPages.flatMap((page) => page.questions.map(({ column }) => column.columnId))
  );

  if (invalidPage) return { pages: filteredPages, blocker: { code: 'invalidPage' } };
  if (hasHiddenRequiredColumn(definition.columns, visibleColumnIds)) {
    return { pages: filteredPages, blocker: { code: 'hiddenRequired' } };
  }
  if (filteredPages.length === 0) {
    return { pages: [], blocker: { code: 'emptyDefinition' } };
  }
  return { pages: filteredPages };
}

export function buildQuestionnaireAnswerValues(
  columns: QuestionnaireColumn[],
  values: QuestionnaireFormValues
): QuestionnaireAnswerValues {
  const answers: QuestionnaireAnswerValues = {};
  columns.forEach((column) => {
    const value = values[column.columnId];
    if (column.type === 'RESOURCE' || isQuestionnaireValueEmpty(value)) return;
    if (Array.isArray(value)) {
      answers[column.columnId] = [...value];
      return;
    }
    if (typeof value === 'string' || typeof value === 'boolean') {
      answers[column.columnId] = value;
    }
  });
  return answers;
}

export function getFirstInvalidQuestionnairePage(
  pages: QuestionnaireRenderPage[],
  values: QuestionnaireFormValues
): { pageIndex: number; columnId: string } | undefined {
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    for (const { column } of pages[pageIndex]?.questions ?? []) {
      if (validateQuestionnaireAnswer(column, values[column.columnId])) {
        return { pageIndex, columnId: column.columnId };
      }
    }
  }
  return undefined;
}

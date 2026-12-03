const enUSQuestionnaire = {
  fallbackName: 'Questionnaire',
  type: {
    exam: 'Exam',
  },
  questionType: {
    text: 'Text',
    singleChoice: 'Single choice',
    multipleChoice: 'Multiple choice',
    number: 'Number',
    datetime: 'Date and time',
    boolean: 'True/false',
    resource: 'Resource',
  },
  questionMeta: '{{index}}. ({{type}})',
  fallbackQuestion: 'Question {{index}}',
  pageFallback: 'Page {{index}}',
  progress: 'Page {{current}} of {{total}}',
  loading: 'Loading questionnaire...',
  loadFailed: 'Unable to load questionnaire',
  empty: 'The questionnaire has no content',
  retry: 'Retry',
  boolean: {
    true: 'Yes',
    false: 'No',
  },
  resource: {
    unsupported:
      'Resource selection is not available yet. This question is excluded from submission.',
  },
  validation: {
    required: 'Complete this question.',
    minLength: 'Enter at least {{count}} characters.',
    maxLength: 'Enter no more than {{count}} characters.',
    numberInvalid: 'Enter a valid number.',
    numberMin: 'The value cannot be less than {{value}}.',
    numberMax: 'The value cannot be greater than {{value}}.',
    numberScale: 'Use no more than {{count}} decimal places.',
    selectionsMin: 'Select at least {{count}} options.',
    selectionsMax: 'Select no more than {{count}} options.',
    choiceInvalid: 'Select a valid option.',
    dateInvalid: 'Select a valid date and time.',
    dateMin: 'The date is earlier than the allowed range.',
    dateMax: 'The date is later than the allowed range.',
    resourceUnsupported:
      'This required resource question is not available for submission in the current version.',
  },
  blocked: {
    title: 'This questionnaire cannot be filled',
    emptyDefinition: 'The questionnaire has no fillable questions.',
    invalidPage: 'A page references a missing question. Contact the questionnaire publisher.',
    hiddenRequired:
      'The questionnaire contains a hidden required question and cannot be submitted.',
  },
  actions: {
    previous: 'Previous',
    next: 'Next',
    submit: 'Submit questionnaire',
    submitting: 'Submitting...',
  },
  leave: {
    title: 'Questionnaire not submitted',
    description: 'Your current answers will be lost if you leave.',
    discard: 'Discard and leave',
  },
  success: {
    title: 'Questionnaire submitted',
    examTitle: 'Exam completed',
    defaultMessage: 'Your response has been submitted.',
    backToDrive: 'Back to Drive',
  },
  result: {
    title: 'Answer review',
    summary: 'Correct: {{correct}} / {{total}}',
    correct: 'Correct',
    incorrect: 'Incorrect',
    yourAnswer: 'Your answer',
    correctAnswer: 'Reference answer',
    noAnswer: 'Not answered',
    explanation: 'Explanation',
    ungraded: '{{count}} question(s) did not include a correct answer and are not graded.',
  },
};

export default enUSQuestionnaire;

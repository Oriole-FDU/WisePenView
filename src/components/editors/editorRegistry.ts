import { lazy } from 'react';

export const editorRegistry = {
  note: lazy(() => import('./Note')),
  pdf: lazy(() => import('./Pdf')),
  skill: lazy(() => import('./Skill')),
  agent: lazy(() => import('./Agent')),
  drawio: lazy(() => import('./Drawio')),
  office: lazy(() => import('./Office')),
  html: lazy(() => import('./Html')),
  video: lazy(() => import('./Video')),
  questionnaire: lazy(() => import('./QuestionnaireEditor')),
} as const;

export { resolveEditorKind } from './editorKind';

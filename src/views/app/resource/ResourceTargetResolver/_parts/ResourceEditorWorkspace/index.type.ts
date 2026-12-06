import type { ReactNode } from 'react';
import type { StoreApi } from 'zustand';

import type { EditorPresentation, EditorTarget } from '@/components/editors';

import type { ResourceTargetResolverProps } from '../../index.type';

export interface ResourceEditorWorkspaceProps {
  target: EditorTarget;
  renderContent?: ResourceTargetResolverProps['renderContent'];
}

export interface WorkspacePresentationState {
  presentation: EditorPresentation;
  onPresentationChange(presentation: EditorPresentation): () => void;
}

export interface ResourceWorkspacePresentationProps {
  target: EditorTarget;
  renderContent?: ResourceTargetResolverProps['renderContent'];
  store: StoreApi<WorkspacePresentationState>;
  children: ReactNode;
}

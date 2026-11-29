import { useWorkspaceRightPanelStore } from '../_store/useWorkspaceRightPanelStore';
import { workspaceRightPanelActions } from '../workspaceRightPanelActions';

export function useWorkspaceRightPanel() {
  const activePanelId = useWorkspaceRightPanelStore((state) => state.activePanelId);
  const panelWidths = useWorkspaceRightPanelStore((state) => state.panelWidths);
  const setPanelWidth = useWorkspaceRightPanelStore((state) => state.setPanelWidth);

  return {
    activePanelId,
    panelWidths,
    openPanel: workspaceRightPanelActions.openPanel,
    togglePanel: workspaceRightPanelActions.togglePanel,
    closePanel: workspaceRightPanelActions.closePanel,
    setPanelWidth,
  };
}

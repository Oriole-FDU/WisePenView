import { useMemoizedFn } from 'ahooks';

import { useWorkspaceRightPanelStore } from '../_store/useWorkspaceRightPanelStore';
import { workspaceRightPanelActions } from '../workspaceRightPanelActions';

export function useWorkspaceRightPanel() {
  const activePanelId = useWorkspaceRightPanelStore((state) => state.activePanelId);
  const panelWidths = useWorkspaceRightPanelStore((state) => state.panelWidths);
  const setActivePanel = useWorkspaceRightPanelStore((state) => state.setActivePanel);
  const setPanelWidth = useWorkspaceRightPanelStore((state) => state.setPanelWidth);
  const closePanel = useMemoizedFn(() => setActivePanel(null));

  return {
    activePanelId,
    panelWidths,
    openPanel: workspaceRightPanelActions.openPanel,
    togglePanel: workspaceRightPanelActions.togglePanel,
    closePanel,
    setPanelWidth,
  };
}

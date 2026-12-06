import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Spin } from '@/components/base/Feedback';
import { HiddenFileInput } from '@/components/base/Input';
import type { DataNode } from '@/components/base/Tree';
import Tree from '@/components/base/Tree';
import { buildDriveTreeData } from '@/components/business/Drive/_common/buildDriveTreeData';
import {
  type DriveActionTarget,
  type DriveViewNode,
  getDriveNodeLabel,
  getDriveScopeGroupId,
} from '@/components/business/Drive/_common/driveComponentModel';
import {
  DriveCreateModal,
  type DriveCreateType,
  DriveDeleteModal,
  RenameNodeModal,
  TrashDeleteModal,
  UploadDocumentModal,
  UploadVideoModal,
} from '@/components/business/Drive/Modals';
import {
  MARKDOWN_NOTE_FILE_ACCEPT,
  useMarkdownNoteImport,
} from '@/components/editors/Note/_hooks/useMarkdownNoteImport';
import { useGroupService, useNoteService } from '@/domains';
import type { DriveResourceLocation, FolderNode, RootNode } from '@/domains/Drive';
import { RESOURCE_KIND } from '@/domains/Resource/model/resourceTarget';
import { useApi } from '@/hooks/useApi';
import { useOpenResource } from '@/hooks/useOpenResource';
import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';

import {
  getSidebarExistingFolderNames,
  isSidebarNodeInTrash,
  SIDEBAR_DISABLED_NODE_IDS,
  SIDEBAR_RENDERABLE_TYPES,
  SIDEBAR_SELECTABLE_TYPES,
} from './_common/sidebarDriveModel';
import { useSidebarDriveScopeStore } from './_common/store/useSidebarDriveScopeStore';
import styles from './_common/style.module.scss';
import { useSidebarDriveTreeController } from './_hooks/useSidebarDriveTreeController';
import type { SidebarDriveCreateAction } from './_parts/SidebarDriveNodeTitle';
import SidebarDriveNodeTitle from './_parts/SidebarDriveNodeTitle';
import SidebarDriveScopeSwitcher from './_parts/SidebarDriveScopeSwitcher';

interface SidebarDriveCreateTarget {
  type: DriveCreateType;
  target: RootNode | FolderNode;
}

function DriveTab() {
  const { t } = useTranslation('drive');
  const groupService = useGroupService();
  const noteService = useNoteService();
  const scope = useSidebarDriveScopeStore((state) => state.scope);
  const groupId = getDriveScopeGroupId(scope);
  const openResource = useOpenResource();
  const [noteTarget, setNoteTarget] = useState<RootNode | FolderNode | null>(null);
  const [uploadDocumentPathTagId, setUploadDocumentPathTagId] = useState<string>();
  const [uploadVideoPathTagId, setUploadVideoPathTagId] = useState<string>();
  const [driveCreateTarget, setDriveCreateTarget] = useState<SidebarDriveCreateTarget | null>(null);
  const [renameTarget, setRenameTarget] = useState<DriveActionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DriveActionTarget | null>(null);
  const importTargetRef = useRef<RootNode | FolderNode | null>(null);
  const { data: groupBaseInfo } = useApi(
    async () => {
      if (!groupId) return undefined;
      return groupService.fetchGroupBaseInfo(groupId);
    },
    {
      ready: Boolean(groupId),
      refreshDeps: [groupId, groupService],
    }
  );
  const rootDisplayName = groupId
    ? groupBaseInfo && groupBaseInfo.groupId === groupId
      ? groupBaseInfo.groupName || undefined
      : undefined
    : t('navigator.personalDrive');

  const resolveContainerMountTagId = (node: RootNode | FolderNode): string | undefined => {
    if (node.type === 'folder') return node.tagId;
    return node.canMountResources ? node.tagId : undefined;
  };
  const resolveContainerResourceLocation = (
    node: RootNode | FolderNode
  ): DriveResourceLocation | undefined => {
    const mountTagId = resolveContainerMountTagId(node);
    return mountTagId ? { scope: node.scope, mountTagId } : undefined;
  };

  const {
    fileInputRef: markdownFileInputRef,
    importing: importingMarkdownNote,
    openFilePicker: openMarkdownFilePicker,
    handleFileChange: handleMarkdownFileChange,
  } = useMarkdownNoteImport({
    getPathTagId: () => {
      const target = importTargetRef.current;
      if (!target) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
          source: 'client',
          meta: {
            reason: 'Markdown 导入目标不存在',
          },
        });
      }
      return resolveContainerMountTagId(target);
    },
    onSuccess: ({ resourceId, title }) => {
      const target = importTargetRef.current;
      importTargetRef.current = null;
      if (!target) return;
      openResource({
        resourceId,
        resourceType: RESOURCE_KIND.NOTE,
        resourceName: title,
        driveLocation: resolveContainerResourceLocation(target),
      });
    },
    onError: () => {
      importTargetRef.current = null;
    },
  });

  const handleCreateNode = (
    node: RootNode | FolderNode,
    action: SidebarDriveCreateAction
  ): void => {
    switch (action) {
      case 'folder':
        setDriveCreateTarget({ type: 'folder', target: node });
        break;
      case 'note':
        setNoteTarget(node);
        break;
      case 'importNote':
        if (importingMarkdownNote) return;
        importTargetRef.current = node;
        openMarkdownFilePicker();
        break;
      case 'drawio':
        setDriveCreateTarget({ type: 'drawio', target: node });
        break;
      case 'skill':
        setDriveCreateTarget({ type: 'skill', target: node });
        break;
      case 'agent':
        setDriveCreateTarget({ type: 'agent', target: node });
        break;
      case 'upload':
        {
          const pathTagId = resolveContainerMountTagId(node);
          if (pathTagId) setUploadDocumentPathTagId(pathTagId);
        }
        break;
      case 'uploadVideo':
        {
          const pathTagId = resolveContainerMountTagId(node);
          if (pathTagId) setUploadVideoPathTagId(pathTagId);
        }
        break;
    }
  };

  function buildChildrenData(
    nodes: DriveViewNode[],
    targetNodeMap: Map<string, DriveViewNode>,
    controls: {
      handleCollapseAll: () => void;
      handleLoadMore: (parentNodeId: string) => void;
    }
  ): DataNode[] {
    return buildDriveTreeData(
      nodes,
      {
        renderableTypes: SIDEBAR_RENDERABLE_TYPES,
        selectableTypes: SIDEBAR_SELECTABLE_TYPES,
        disabledNodeIds: SIDEBAR_DISABLED_NODE_IDS,
        // 侧边栏的目录只用于浏览和展开，不参与选中；关闭置灰可避免目录被标记为 disabled 后无法展开。
        dimUnselectableNodes: false,
        interactiveLoadingNodes: true,
        getTreeKey: (node) => node.id,
        renderTitle: (node) => (
          <SidebarDriveNodeTitle
            node={node}
            rootDisplayName={node.type === 'root' ? rootDisplayName : undefined}
            scopeSwitcher={node.type === 'root' ? <SidebarDriveScopeSwitcher /> : undefined}
            onCreateNode={handleCreateNode}
            onCollapseAll={node.type === 'root' ? controls.handleCollapseAll : undefined}
            onLoadMoreNode={
              node.type === 'loading' ? () => controls.handleLoadMore(node.parentId) : undefined
            }
            onRenameNode={setRenameTarget}
            onDeleteNode={setDeleteTarget}
          />
        ),
      },
      targetNodeMap
    );
  }
  const {
    expandedKeys,
    handleExpand,
    handleLoadData,
    handleSelect,
    nodeMap,
    refreshTree,
    selectedKeys,
    treeData,
    treeLoading,
  } = useSidebarDriveTreeController({
    scope,
    rootDisplayName,
    buildTreeData: buildChildrenData,
    onOpenResource: (node) => {
      openResource({
        resourceId: node.resourceId,
        resourceType: node.resourceType,
        resourceName: node.title,
        driveLocation: {
          scope: node.scope,
          mountTagId: node.mountTagId,
        },
      });
    },
  });

  useApi(
    async () => {
      if (!noteTarget) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.INTERNAL_STATE,
          source: 'client',
          meta: {
            reason: '笔记创建目标不存在',
          },
        });
      }
      const { resourceId } = await noteService.createNote({
        title: t('create.defaultNoteTitle'),
        pathTagId: resolveContainerMountTagId(noteTarget),
      });
      if (!resourceId) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.NOTE_CREATE_RESOURCE_ID_MISSING,
          source: 'client',
        });
      }
      return {
        resourceId,
        target: noteTarget,
      };
    },
    {
      ready: Boolean(noteTarget),
      refreshDeps: [noteTarget],
      onSuccess: ({ resourceId, target }) => {
        setNoteTarget(null);
        openResource({
          resourceId,
          resourceType: RESOURCE_KIND.NOTE,
          driveLocation: resolveContainerResourceLocation(target),
        });
      },
      onErrorEffect: () => {
        setNoteTarget(null);
      },
    }
  );

  const showSpin = treeLoading && treeData.length === 0;
  const showEmpty = !treeLoading && treeData.length === 0;
  const existingFolderNames =
    driveCreateTarget?.type === 'folder'
      ? getSidebarExistingFolderNames(nodeMap, driveCreateTarget.target.id)
      : [];
  const isDeleteTargetInTrash = isSidebarNodeInTrash(deleteTarget, nodeMap);

  return (
    <div className={styles.sidebar}>
      <HiddenFileInput
        ref={markdownFileInputRef}
        accept={MARKDOWN_NOTE_FILE_ACCEPT}
        onChange={handleMarkdownFileChange}
        hidden
      />
      {showSpin ? (
        <div className={styles.stateBlock}>
          <Spin />
        </div>
      ) : showEmpty ? (
        <div className={styles.stateBlock}>
          <EmptyState title={t('navigator.empty')} showIcon={false} size="compact" />
        </div>
      ) : (
        <Tree
          treeData={treeData}
          className={styles.tree}
          blockNode
          selectable
          expandAction="click"
          selectedKeys={selectedKeys}
          expandedKeys={expandedKeys}
          onSelect={handleSelect}
          onExpand={handleExpand}
          loadData={handleLoadData}
        />
      )}
      {uploadDocumentPathTagId ? (
        <UploadDocumentModal
          isOpen
          pathTagId={uploadDocumentPathTagId}
          onOpenChange={(open) => {
            if (!open) setUploadDocumentPathTagId(undefined);
          }}
          onSuccess={refreshTree}
        />
      ) : null}
      {uploadVideoPathTagId ? (
        <UploadVideoModal
          isOpen
          pathTagId={uploadVideoPathTagId}
          onOpenChange={(open) => {
            if (!open) setUploadVideoPathTagId(undefined);
          }}
          onSuccess={refreshTree}
        />
      ) : null}
      {driveCreateTarget ? (
        <DriveCreateModal
          type={driveCreateTarget.type}
          isOpen
          parent={driveCreateTarget.target}
          pathTagId={resolveContainerMountTagId(driveCreateTarget.target)}
          parentLabel={getDriveNodeLabel(driveCreateTarget.target)}
          existingFolderNames={existingFolderNames}
          onOpenChange={(open) => {
            if (!open) setDriveCreateTarget(null);
          }}
          onSuccess={(createdId, type) => {
            const target = driveCreateTarget.target;
            if (type === 'folder') {
              setDriveCreateTarget(null);
              refreshTree();
              return;
            }
            setDriveCreateTarget(null);
            openResource({
              resourceId: createdId,
              resourceType: type,
              driveLocation: resolveContainerResourceLocation(target),
            });
          }}
        />
      ) : null}
      <RenameNodeModal
        isOpen={Boolean(renameTarget)}
        node={renameTarget}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        onSuccess={refreshTree}
      />
      {isDeleteTargetInTrash ? (
        <TrashDeleteModal
          isOpen={Boolean(deleteTarget)}
          nodes={deleteTarget ? [deleteTarget] : []}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          onSuccess={refreshTree}
        />
      ) : (
        <DriveDeleteModal
          isOpen={Boolean(deleteTarget)}
          node={deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          onSuccess={refreshTree}
        />
      )}
    </div>
  );
}

export default DriveTab;

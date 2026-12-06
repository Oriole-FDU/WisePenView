import { toast } from '@heroui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useCourseService } from '@/domains';
import type { CourseOutlineEditRequest, CourseOutlineNode } from '@/domains/Course';
import { useApi } from '@/hooks/useApi';
import {
  FRONTEND_CLIENT_ERROR,
  isWisePenError,
  parseErrorMessage,
  reportError,
} from '@/utils/error';

import type { RefreshCourseOutline } from '../../../_common/resourcePages';
import {
  buildResourceOrders,
  type CourseOutlineContainerNode,
  type CourseOutlineResourceTarget,
  findCourseOutlineContainerSiblings,
} from '../_common/model';

type SectionDialog =
  { type: 'create'; parentId?: string } | { type: 'rename'; nodeId: string } | null;

interface UseCourseOutlineEditingControllerOptions {
  courseId: string;
  nodes: CourseOutlineNode[];
  onMutated: RefreshCourseOutline;
}

export const useCourseOutlineEditingController = ({
  courseId,
  nodes,
  onMutated,
}: UseCourseOutlineEditingControllerOptions) => {
  const { t } = useTranslation('course');
  const courseService = useCourseService();
  const [sectionDialog, setSectionDialog] = useState<SectionDialog>(null);
  const [sectionName, setSectionName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CourseOutlineContainerNode>();
  const [cloudTarget, setCloudTarget] = useState<CourseOutlineContainerNode>();
  const [localTarget, setLocalTarget] = useState<CourseOutlineContainerNode>();
  const [moveTarget, setMoveTarget] = useState<CourseOutlineResourceTarget>();
  const [removeTarget, setRemoveTarget] = useState<CourseOutlineResourceTarget>();
  const [pendingEdit, setPendingEdit] = useState<CourseOutlineEditRequest>();
  const [editMessage, setEditMessage] = useState<string>();
  const refresh = (ids?: string[]) => void onMutated(ids).catch(() => undefined);
  const refreshEditedResources = (request: CourseOutlineEditRequest, placementsSaved: boolean) => {
    const reveal = placementsSaved
      ? request.placements.flatMap(({ resourceId, targetTagId }) =>
          targetTagId ? [{ nodeId: targetTagId, resourceId }] : []
        )
      : [];
    const affected = new Set(request.orders.map(({ tagId }) => tagId));
    for (const { sourceTagId, targetTagId } of request.placements) {
      if (sourceTagId) affected.add(sourceTagId);
      if (targetTagId) affected.add(targetTagId);
    }
    void onMutated([...affected], reveal).catch(() => undefined);
  };

  const createChapterRequest = useApi(
    async (name: string) => {
      const normalizedName = name.trim();
      if (!normalizedName) return;
      await courseService.createCourseOutlineSection({
        courseId,
        name: normalizedName,
      });
    },
    {
      manual: true,
      onSuccess: () => {
        refresh();
        toast.success(t('editor.outline.saved'));
      },
    }
  );

  const saveSectionRequest = useApi(
    async () => {
      const name = sectionName.trim();
      if (!sectionDialog || !name) return;
      if (sectionDialog.type === 'create') {
        await courseService.createCourseOutlineSection({
          courseId,
          parentId: sectionDialog.parentId,
          name,
        });
        return;
      }
      await courseService.renameCourseOutlineSection({
        courseId,
        nodeId: sectionDialog.nodeId,
        name,
      });
    },
    {
      manual: true,
      onSuccess: () => {
        setSectionDialog(null);
        setSectionName('');
        refresh();
        toast.success(t('editor.outline.saved'));
      },
    }
  );

  const deleteSectionRequest = useApi(
    async () => {
      if (!deleteTarget) return;
      await courseService.deleteCourseOutlineSection({
        courseId,
        nodeId: deleteTarget.nodeId,
      });
    },
    {
      manual: true,
      onSuccess: () => {
        setDeleteTarget(undefined);
        refresh();
        toast.success(t('editor.outline.saved'));
      },
    }
  );

  const reorderRequest = useApi(
    async (orderedNodeIds: string[]) => {
      try {
        await courseService.reorderCourseOutlineSections({ courseId, orderedNodeIds });
      } finally {
        await onMutated([]);
      }
    },
    {
      manual: true,
      onSuccess: () => toast.success(t('editor.outline.saved')),
      onError: (error) => reportError(error, { message: t('outline.sectionOrderFailed') }),
    }
  );

  const resourceEdit = useApi(
    (request: CourseOutlineEditRequest) => courseService.editOutlineResources(request),
    {
      manual: true,
      onSuccess: (_, [request]) => {
        setPendingEdit(undefined);
        setEditMessage(undefined);
        refreshEditedResources(request, true);
        toast.success(t('editor.outline.saved'));
      },
      onError: (error, [request]) => {
        const code = isWisePenError(error) ? error.code : undefined;
        const conflict = code === FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT;
        const invalid = code === FRONTEND_CLIENT_ERROR.VALIDATION;
        const sortPending = code === FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_SORT_PENDING;
        const rejected = isWisePenError(error) && error.meta?.httpStatus === 400;
        setPendingEdit(conflict || invalid || rejected ? undefined : request);
        const message = conflict
          ? 'outline.editConflict'
          : invalid
            ? 'outline.editInvalid'
            : sortPending
              ? 'outline.sortPending'
              : 'outline.editUnconfirmed';
        setEditMessage(rejected ? parseErrorMessage(error) : t(message));
        refreshEditedResources(request, sortPending);
      },
    }
  );

  const beginEdit = (
    placements: CourseOutlineEditRequest['placements'],
    dragOrder?: { tagId: string; resourceIds: string[] }
  ) => {
    if (editMessage || resourceEdit.loading) return;
    setEditMessage(undefined);
    resourceEdit.run({
      groupId: courseId,
      placements,
      orders: buildResourceOrders(nodes, placements, dragOrder),
    });
  };

  const mount = (target: CourseOutlineContainerNode, selectedIds: string[]) => {
    const resourceIds = [...new Set(selectedIds)];
    beginEdit(resourceIds.map((resourceId) => ({ resourceId, targetTagId: target.nodeId })));
    setCloudTarget(undefined);
  };

  const moveResource = ({
    target,
    targetNodeId,
    orderedResourceIds,
  }: {
    target: CourseOutlineResourceTarget;
    targetNodeId: string;
    orderedResourceIds?: string[];
  }) => {
    beginEdit(
      [
        {
          resourceId: target.node.resourceId,
          sourceTagId: target.parentId,
          targetTagId: targetNodeId,
          expectedTagIds: target.node.currentTagIds ?? [target.parentId],
        },
      ],
      orderedResourceIds ? { tagId: targetNodeId, resourceIds: orderedResourceIds } : undefined
    );
    setMoveTarget(undefined);
  };

  const removeResource = () => {
    if (!removeTarget) return;
    const { node, parentId } = removeTarget;
    const expectedTagIds = node.currentTagIds ?? [parentId];
    beginEdit([{ resourceId: node.resourceId, sourceTagId: parentId, expectedTagIds }]);
    setRemoveTarget(undefined);
  };

  const openCreate = (parentId?: string) => {
    setSectionName('');
    setSectionDialog({ type: 'create', parentId });
  };

  const openRename = (node: CourseOutlineContainerNode) => {
    setSectionName(node.title);
    setSectionDialog({ type: 'rename', nodeId: node.nodeId });
  };

  const openDelete = (node: CourseOutlineContainerNode) => {
    setDeleteTarget(node);
  };

  const openCloudMount = (node: CourseOutlineContainerNode) => {
    setCloudTarget(node);
  };

  const openLocalUpload = (node: CourseOutlineContainerNode) => {
    setLocalTarget(node);
  };

  const openResourceMovement = (target: CourseOutlineResourceTarget) => {
    setMoveTarget(target);
  };

  const openResourceRemoval = (target: CourseOutlineResourceTarget) => {
    setRemoveTarget(target);
  };

  const confirmResourceMovement = (targetNodeId: string) => {
    if (!moveTarget) return;
    moveResource({ target: moveTarget, targetNodeId });
  };

  const canMoveContainer = (node: CourseOutlineContainerNode, offset: -1 | 1) => {
    const siblings = findCourseOutlineContainerSiblings(nodes, node.nodeId) ?? [];
    const index = siblings.findIndex((item) => item.nodeId === node.nodeId);
    const targetIndex = index + offset;
    return index >= 0 && targetIndex >= 0 && targetIndex < siblings.length;
  };

  const moveSection = (node: CourseOutlineContainerNode, offset: -1 | 1) => {
    if (reorderRequest.loading) return;
    const siblings = findCourseOutlineContainerSiblings(nodes, node.nodeId);
    if (!siblings) return;
    const ids = siblings.map((item) => item.nodeId);
    const index = ids.indexOf(node.nodeId);
    if (index < 0 || index + offset < 0 || index + offset >= ids.length) return;
    ids.splice(index, 1);
    ids.splice(index + offset, 0, node.nodeId);
    reorderRequest.run(ids);
  };

  return {
    resourceEdit: {
      message: editMessage,
      pending: Boolean(pendingEdit),
      busy: Boolean(editMessage) || resourceEdit.loading,
      loading: resourceEdit.loading,
      retry: () => {
        if (pendingEdit && !resourceEdit.loading) resourceEdit.run(pendingEdit);
      },
      dismiss: () => {
        setPendingEdit(undefined);
        setEditMessage(undefined);
      },
    },
    chapterCreation: {
      loading: createChapterRequest.loading,
      submit: createChapterRequest.runAsync,
    },
    sectionDialog: {
      value: sectionDialog,
      name: sectionName,
      setName: setSectionName,
      loading: saveSectionRequest.loading,
      openCreate,
      openRename,
      close: () => setSectionDialog(null),
      submit: saveSectionRequest.run,
    },
    sectionDeletion: {
      target: deleteTarget,
      loading: deleteSectionRequest.loading,
      open: openDelete,
      close: () => setDeleteTarget(undefined),
      confirm: deleteSectionRequest.run,
    },
    sectionReorder: {
      loading: reorderRequest.loading,
      canMove: canMoveContainer,
      move: moveSection,
      reorder: reorderRequest.run,
    },
    cloudMount: {
      target: cloudTarget,
      submit: mount,
      open: openCloudMount,
      close: () => setCloudTarget(undefined),
    },
    localUpload: {
      target: localTarget,
      open: openLocalUpload,
      close: () => setLocalTarget(undefined),
    },
    resourceMovement: {
      target: moveTarget,
      loading: resourceEdit.loading,
      open: openResourceMovement,
      close: () => setMoveTarget(undefined),
      confirm: confirmResourceMovement,
      moveToPosition: moveResource,
    },
    resourceRemoval: {
      target: removeTarget,
      loading: resourceEdit.loading,
      open: openResourceRemoval,
      close: () => setRemoveTarget(undefined),
      confirm: removeResource,
    },
  };
};

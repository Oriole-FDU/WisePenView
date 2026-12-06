import { useLatest, useUnmount } from 'ahooks';
import { useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useCourseService } from '@/domains';
import type {
  CourseOutlineNode,
  CourseOutlineReference,
  CourseOutlineResourceNode,
} from '@/domains/Course';
import { useApi } from '@/hooks/useApi';
import { reportError } from '@/utils/error';
import { buildCourseLearningPath, buildCoursePath } from '@/utils/navigation/appRoute';
import { buildChatSessionLocation, getChatSessionId } from '@/utils/navigation/chatRoute';

import {
  type CourseOutlineResourcePageState,
  filterCourseOutline,
  findOutlineNode,
  findOutlineResourceByResourceId,
} from '../_common/model';
import {
  createCourseResourcePages,
  findResourceAcrossPages,
  type RefreshCourseOutline,
} from '../_common/resourcePages';

export const useCourseLearningNavigationController = (course: CourseOutlineReference) => {
  const { courseId } = course;
  const courseService = useCourseService();
  const navigate = useNavigate();
  const location = useLocation();
  const { outlineNodeId = '' } = useParams<{ outlineNodeId: string }>();
  const currentRoute = useLatest(outlineNodeId);
  const [searchQuery, setSearchQuery] = useState('');
  const [readIds, setReadIds] = useState(new Set<string>());
  const [pages] = useState(() =>
    createCourseResourcePages(
      (nodeId, cursor) => courseService.loadCourseOutlineResources({ courseId, nodeId, cursor }),
      (error) => reportError(error, { toast: 'silence' })
    )
  );
  useUnmount(() => pages.invalidate([...pages.getSnapshot().keys()]));
  const pageSnapshot = useSyncExternalStore(pages.subscribe, pages.getSnapshot);
  const outline = useApi(() => courseService.getCourseOutline(course), { showErrorToast: false });
  const structure = outline.data?.nodes ?? [];
  const loadFrom = (nodes: CourseOutlineNode[]) => (nodeId: string, cursor?: string) => {
    const node = findOutlineNode(nodes, nodeId);
    if (!node || node.nodeType === 'RESOURCE') return Promise.resolve(undefined);
    return pages.load(nodeId, cursor, node.resourceOrder);
  };
  const load = loadFrom(structure);
  const chapterIds: string[] = [];
  const resourcePageStateMap = new Map<string, CourseOutlineResourcePageState>();
  const addPages = (nodes: CourseOutlineNode[]): CourseOutlineNode[] =>
    nodes.map((node) => {
      if (node.nodeType === 'RESOURCE') return node;
      chapterIds.push(node.nodeId);
      const children = addPages(node.children);
      const entries = pageSnapshot.get(node.nodeId);
      if (!entries) return { ...node, children };

      const resources = new Map<string, CourseOutlineResourceNode>();
      const pageState: CourseOutlineResourcePageState = {
        loaded: false,
        loading: false,
        retrying: false,
        failed: false,
        loadedCount: 0,
        total: 0,
      };
      for (const [cursor, entry] of entries) {
        if (entry.status === 'ready') {
          entry.page.list.forEach((resource) =>
            resources.set(
              resource.resourceId,
              !resource.read && readIds.has(resource.resourceId)
                ? { ...resource, read: true }
                : resource
            )
          );
          pageState.loaded = true;
          pageState.total = entry.page.total;
          pageState.nextCursor = entry.page.nextCursor;
        } else if (entry.status === 'loading') {
          pageState.loading = true;
          pageState.retrying ||= entry.retrying;
        } else {
          pageState.failed = true;
          pageState.failedCursor = cursor;
        }
      }
      pageState.loadedCount = resources.size;
      resourcePageStateMap.set(node.nodeId, pageState);
      return { ...node, children: [...children, ...resources.values()] };
    });
  const outlineNodes = addPages(structure);
  const validChapterIds = new Set(chapterIds);

  const [linkedChapterId, linkedResourceId] = outlineNodeId.split(':', 2);
  const isLinkedChapter = Boolean(linkedChapterId && validChapterIds.has(linkedChapterId));
  const routeNode = findOutlineNode(outlineNodes, outlineNodeId);
  const linkedRequest = useApi(
    async () => {
      if (!linkedChapterId) return;
      if (linkedResourceId) {
        await findResourceAcrossPages(
          chapterIds,
          {
            nodeId: linkedChapterId,
            resourceId: linkedResourceId,
          },
          load,
          false
        );
      } else {
        await load(linkedChapterId);
      }
    },
    {
      ready: isLinkedChapter,
      refreshDeps: [outlineNodeId, isLinkedChapter],
      showErrorToast: false,
    }
  );

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const visibleNodes = filterCourseOutline(outlineNodes, normalizedQuery);
  const selectedNode = routeNode ?? (outlineNodeId ? undefined : outlineNodes[0]);
  const selectedResources =
    selectedNode?.nodeType !== 'RESOURCE'
      ? (selectedNode?.children.filter((node) => node.nodeType === 'RESOURCE') ?? [])
      : [];
  const unreadResourceId =
    selectedNode?.nodeType === 'RESOURCE' && !selectedNode.read ? selectedNode.resourceId : '';
  useApi(() => courseService.setResourceRead({ resourceId: unreadResourceId }), {
    ready: Boolean(unreadResourceId),
    refreshDeps: [unreadResourceId],
    onSuccess: () => setReadIds((current) => new Set(current).add(unreadResourceId)),
  });

  const expandOutlineNode = (nodeId: string) => {
    if (validChapterIds.has(nodeId)) void load(nodeId).catch(() => undefined);
  };
  const loadMoreOutlineResources = (nodeId: string) => {
    const state = resourcePageStateMap.get(nodeId);
    const cursor = state?.failedCursor ?? state?.nextCursor;
    if (validChapterIds.has(nodeId) && cursor && !state?.loading) {
      void load(nodeId, cursor).catch(() => undefined);
    }
  };

  const refresh: RefreshCourseOutline = async (affectedIds, reveal = []) => {
    const invalidated = affectedIds ?? [...pages.getSnapshot().keys()];
    const updated = await outline.refreshAsync();
    pages.invalidate(invalidated);
    const loadUpdated = loadFrom(updated.nodes);
    const loadIds = invalidated.filter((id) => findOutlineNode(updated.nodes, id));
    const [nodeId, resourceId] = currentRoute.current.split(':', 2);
    const locations = resourceId ? [...reveal, { nodeId, resourceId }] : reveal;
    await Promise.allSettled([
      ...loadIds.map((id) => loadUpdated(id)),
      ...locations
        .filter(({ nodeId }) => loadIds.includes(nodeId))
        .map((location) =>
          findResourceAcrossPages([location.nodeId], location, loadUpdated, false)
        ),
    ]);
  };

  const openOutlineNode = (nodeId: string) =>
    navigate(
      buildChatSessionLocation(
        { pathname: buildCourseLearningPath(courseId, nodeId) },
        getChatSessionId(location)
      )
    );

  const nextResource = useApi(
    async (from: string) => {
      if (from !== outlineNodeId || !linkedChapterId || !linkedResourceId) return;
      const revision = pages.getRevision();
      const resource = await findResourceAcrossPages(
        chapterIds,
        {
          nodeId: linkedChapterId,
          resourceId: linkedResourceId,
        },
        load,
        true
      );
      if (currentRoute.current !== from || pages.getRevision() !== revision) return;
      if (!resource) return revision;
      await openOutlineNode(resource.nodeId);
    },
    { manual: true, showErrorToast: false }
  );

  return {
    status: outline.data?.status,
    outlineNodes,
    visibleNodes,
    selectedNode,
    selectedResources,
    selectedChapterId: isLinkedChapter ? linkedChapterId : undefined,
    searchQuery,
    setSearchQuery,
    loading: outline.loading,
    error: outline.error,
    linkLoading: linkedRequest.loading || resourcePageStateMap.get(linkedChapterId)?.loading,
    linkError: linkedRequest.error || resourcePageStateMap.get(linkedChapterId)?.failed,
    retryLink: linkedRequest.refresh,
    resourcePageStateMap,
    expandOutlineNode,
    loadMoreOutlineResources,
    refresh,
    openOutlineNode,
    nextResource: {
      run: () => nextResource.run(outlineNodeId),
      loading: nextResource.params[0] === outlineNodeId && nextResource.loading,
      failed: nextResource.params[0] === outlineNodeId && Boolean(nextResource.error),
      atEnd: nextResource.params[0] === outlineNodeId && nextResource.data === pages.getRevision(),
    },
    openResource: (resourceId: string) => {
      const resource = findOutlineResourceByResourceId(outlineNodes, resourceId);
      if (resource) void openOutlineNode(resource.nodeId);
    },
    openCourseHome: () =>
      navigate(
        buildChatSessionLocation(
          { pathname: buildCoursePath(courseId, 'home') },
          getChatSessionId(location)
        )
      ),
  };
};

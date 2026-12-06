import type { CourseOutlineResourceNode, CourseOutlineResourcePage } from '@/domains/Course';

export interface CourseResourceLocation {
  nodeId: string;
  resourceId: string;
}

export type RefreshCourseOutline = (
  affectedIds?: string[],
  reveal?: CourseResourceLocation[]
) => Promise<void>;

type PageEntry =
  | { status: 'loading'; result: Promise<CourseOutlineResourcePage | undefined>; retrying: boolean }
  | { status: 'ready'; page: CourseOutlineResourcePage }
  | { status: 'failed' };

export function createCourseResourcePages(
  fetchPage: (nodeId: string, cursor?: string) => Promise<CourseOutlineResourcePage>,
  onError: (error: unknown) => void
) {
  let snapshot = new Map<string, ReadonlyMap<string, PageEntry>>();
  const orderedChapters = new Map<
    string,
    Promise<{ list: CourseOutlineResourceNode[]; pageSize: number }>
  >();
  let revision = 0;
  const listeners = new Set<() => void>();

  const publish = (next: typeof snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const setPage = (nodeId: string, pageId: string, entry: PageEntry) => {
    publish(new Map(snapshot).set(nodeId, new Map(snapshot.get(nodeId)).set(pageId, entry)));
  };
  const readOrderedChapter = async (nodeId: string, resourceOrder: string[]) => {
    const resources = new Map<string, CourseOutlineResourceNode>();
    const first = await fetchPage(nodeId);
    let page = first;
    for (;;) {
      page.list.forEach((resource) => resources.set(resource.resourceId, resource));
      if (!page.nextCursor) break;
      page = await fetchPage(nodeId, page.nextCursor);
    }
    const ordered: CourseOutlineResourceNode[] = [];
    for (const id of resourceOrder) {
      const resource = resources.get(id);
      if (!resource) continue;
      ordered.push(resource);
      resources.delete(id);
    }
    ordered.push(...resources.values());
    return { list: ordered, pageSize: Math.max(first.list.length, 1) };
  };

  const fetchOrderedPage = async (nodeId: string, resourceOrder: string[], pageId: string) => {
    let chapter = orderedChapters.get(nodeId);
    if (!chapter) {
      // ponytail: 旧接口无法按 resourceOrder 分页，只在展开有自定义顺序的章节时读完整章。
      chapter = readOrderedChapter(nodeId, resourceOrder);
      orderedChapters.set(nodeId, chapter);
    }
    try {
      const { list, pageSize } = await chapter;
      const page = Number(pageId);
      return {
        list: list.slice((page - 1) * pageSize, page * pageSize),
        total: list.length,
        nextCursor: page * pageSize < list.length ? String(page + 1) : undefined,
      };
    } catch (error) {
      if (orderedChapters.get(nodeId) === chapter) orderedChapters.delete(nodeId);
      throw error;
    }
  };

  const load = (
    nodeId: string,
    cursor?: string,
    resourceOrder?: string[]
  ): Promise<CourseOutlineResourcePage | undefined> => {
    const pageId = cursor ?? '1';
    const existing = snapshot.get(nodeId)?.get(pageId);
    if (existing?.status === 'ready') return Promise.resolve(existing.page);
    if (existing?.status === 'loading') return existing.result;

    const result = Promise.resolve().then(async () => {
      try {
        const page = resourceOrder?.length
          ? await fetchOrderedPage(nodeId, resourceOrder, pageId)
          : await fetchPage(nodeId, cursor);
        if (snapshot.get(nodeId)?.get(pageId) !== request) return undefined;
        setPage(nodeId, pageId, { status: 'ready', page });
        return page;
      } catch (error) {
        if (snapshot.get(nodeId)?.get(pageId) === request) {
          onError(error);
          setPage(nodeId, pageId, { status: 'failed' });
          throw error;
        }
        return undefined;
      }
    });
    const request: PageEntry = {
      status: 'loading',
      result,
      retrying: existing?.status === 'failed',
    };
    setPage(nodeId, pageId, request);
    return result;
  };

  return {
    load,
    getSnapshot: () => snapshot,
    getRevision: () => revision,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    invalidate: (nodeIds: string[]) => {
      revision++;
      const next = new Map(snapshot);
      for (const nodeId of nodeIds) {
        next.delete(nodeId);
        orderedChapters.delete(nodeId);
      }
      publish(next);
    },
  };
}

export async function findResourceAcrossPages(
  chapterIds: string[],
  current: CourseResourceLocation,
  load: ReturnType<typeof createCourseResourcePages>['load'],
  next: boolean
): Promise<CourseOutlineResourceNode | undefined> {
  const start = chapterIds.indexOf(current.nodeId);
  if (start < 0) return undefined;

  let found = false;
  for (const nodeId of chapterIds.slice(start)) {
    let cursor: string | undefined;
    do {
      const page = await load(nodeId, cursor);
      if (!page) return undefined;
      for (const resource of page.list) {
        if (found && (nodeId !== current.nodeId || resource.resourceId !== current.resourceId))
          return resource;
        if (resource.resourceId === current.resourceId) {
          if (!next) return resource;
          found = true;
        }
      }
      cursor = page.nextCursor;
    } while (cursor !== undefined);
    if (!next || !found) return undefined;
  }
  return undefined;
}

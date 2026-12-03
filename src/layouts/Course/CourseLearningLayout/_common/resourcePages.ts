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
  | { status: 'loading'; result: Promise<CourseOutlineResourcePage | undefined> }
  | { status: 'ready'; page: CourseOutlineResourcePage }
  | { status: 'failed' };

export function createCourseResourcePages(
  fetchPage: (nodeId: string, cursor?: string) => Promise<CourseOutlineResourcePage>,
  onError: (error: unknown) => void
) {
  let snapshot = new Map<string, ReadonlyMap<string, PageEntry>>();
  let revision = 0;
  const listeners = new Set<() => void>();

  const publish = (next: typeof snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const setPage = (nodeId: string, pageId: string, entry: PageEntry) => {
    publish(new Map(snapshot).set(nodeId, new Map(snapshot.get(nodeId)).set(pageId, entry)));
  };
  const load = (
    nodeId: string,
    cursor?: string
  ): Promise<CourseOutlineResourcePage | undefined> => {
    const pageId = cursor ?? '1';
    const existing = snapshot.get(nodeId)?.get(pageId);
    if (existing?.status === 'ready') return Promise.resolve(existing.page);
    if (existing?.status === 'loading') return existing.result;

    const result = Promise.resolve().then(async () => {
      try {
        const page = await fetchPage(nodeId, cursor);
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
    const request: PageEntry = { status: 'loading', result };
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
      nodeIds.forEach((nodeId) => next.delete(nodeId));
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

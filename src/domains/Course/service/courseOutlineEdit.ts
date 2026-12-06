import { type IResourceService, RESOURCE_SORT_BY, RESOURCE_SORT_DIR } from '@/domains/Resource';
import { type TagTreeNode } from '@/domains/Tag';
import { createError, FRONTEND_CLIENT_ERROR, type FrontendClientErrorCode } from '@/utils/error';

import { CourseServicesMap } from '../mapper/CourseServices.map';
import type { CourseOutlineEditRequest } from './index.type';

const editError = (code: FrontendClientErrorCode, cause?: unknown) =>
  createError({ code, source: 'client', cause });

const sameOrder = (left: string[], right: string[]) =>
  left.length === right.length && left.every((id, index) => id === right[index]);

const sameBindings = (left: string[], right: string[]) =>
  left[0] === right[0] && left.length === right.length && left.every((id) => right.includes(id));

const readBindings = async (
  resourceService: IResourceService,
  groupId: string,
  resourceIds: string[]
) => {
  const remaining = new Set(resourceIds);
  const bindings = new Map<string, string[]>();
  // ponytail: 旧接口只能按页查组内资源，找到全部目标后即停止。
  for (let page = 1; remaining.size > 0; page += 1) {
    const result = await resourceService.getGroupResources({
      groupId,
      page,
      size: 100,
      sortBy: RESOURCE_SORT_BY.UPDATE_TIME,
      sortDir: RESOURCE_SORT_DIR.DESC,
    });
    for (const resource of result.list) {
      if (!remaining.delete(resource.resourceId)) continue;
      const bind = resource.tagBinds?.find((item) => item.groupId === groupId);
      const tagIds = Object.keys(bind?.tags ?? {});
      bindings.set(
        resource.resourceId,
        bind?.primaryTagId ? [...new Set([bind.primaryTagId, ...tagIds])] : tagIds
      );
    }
    if (result.list.length === 0 || page >= result.totalPage) break;
  }
  return bindings;
};

export const editCourseOutlineResources = async (
  { groupId, placements, orders }: CourseOutlineEditRequest,
  resourceService: IResourceService,
  readSections: () => Promise<ReadonlyMap<string, TagTreeNode>>,
  writeOrder: (tag: TagTreeNode, orderedIds: string[]) => Promise<void>
) => {
  const getPendingOrders = (sections: ReadonlyMap<string, TagTreeNode>) =>
    orders.flatMap(({ tagId, expectedResourceIds, orderedResourceIds }) => {
      const tag = sections.get(tagId);
      if (!tag) throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT);
      const saved = CourseServicesMap.getCourseOutlineResourceOrder(tag.tagMetaInfo);
      if (sameOrder(saved, orderedResourceIds)) return [];
      if (!sameOrder(saved, expectedResourceIds)) {
        throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT);
      }
      return [{ tag, orderedResourceIds }];
    });

  const [sections, bindings] = await Promise.all([
    readSections(),
    readBindings(
      resourceService,
      groupId,
      placements.map(({ resourceId }) => resourceId)
    ),
  ]);
  const initialOrders = getPendingOrders(sections);
  const mounts = new Map<string, string[]>();
  const changes = placements.flatMap((placement) => {
    const { resourceId, sourceTagId, targetTagId } = placement;
    if (
      (sourceTagId && !sections.has(sourceTagId)) ||
      (targetTagId && !sections.has(targetTagId))
    ) {
      throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT);
    }
    const actual = bindings.get(resourceId) ?? [];
    const expected = (placement.expectedTagIds ??= actual);
    if (!sourceTagId && !targetTagId) throw editError(FRONTEND_CLIENT_ERROR.VALIDATION);
    if (sourceTagId && !expected.includes(sourceTagId)) {
      throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT);
    }
    const desired = sourceTagId
      ? expected.flatMap((id) => {
          if (id !== sourceTagId || id === targetTagId) return [id];
          return targetTagId && !expected.includes(targetTagId) ? [targetTagId] : [];
        })
      : targetTagId && !expected.includes(targetTagId)
        ? [...expected, targetTagId]
        : expected;
    if (sameBindings(actual, desired)) return [];
    if (!sameBindings(actual, expected)) {
      throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_EDIT_CONFLICT);
    }

    if (!sourceTagId && targetTagId) {
      const ids = mounts.get(targetTagId) ?? [];
      ids.push(resourceId);
      mounts.set(targetTagId, ids);
      return [];
    }
    if (!sourceTagId) return [];
    // 旧接口解除主挂载会清空本组标签，先将主挂载移到剩余标签。
    const nextTagId = targetTagId ?? (actual[0] === sourceTagId ? desired[0] : undefined);
    return [{ resourceId, sourceTagId, nextTagId }];
  });

  for (const [targetTagId, resourceIds] of mounts) {
    await resourceService.mountResourcesToGroup({ groupId, targetTagId, resourceIds });
  }
  for (const { resourceId, sourceTagId, nextTagId } of changes) {
    const params = { groupId, resourceSourceTagMap: { [resourceId]: sourceTagId } };
    if (nextTagId) {
      await resourceService.moveResourcesInGroup({ ...params, targetTagId: nextTagId });
    } else {
      await resourceService.unmountResourcesToGroup(params);
    }
  }

  if (initialOrders.length === 0) return;
  let latestSections = sections;
  try {
    if (mounts.size || changes.length) latestSections = await readSections();
  } catch (error) {
    throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_SORT_PENDING, error);
  }
  for (const { tag, orderedResourceIds } of getPendingOrders(latestSections)) {
    try {
      await writeOrder(tag, orderedResourceIds);
    } catch (error) {
      throw editError(FRONTEND_CLIENT_ERROR.COURSE_OUTLINE_SORT_PENDING, error);
    }
  }
};

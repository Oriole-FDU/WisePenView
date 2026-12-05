import { findMockTag, TagApi } from '@/domains/Tag/mock/TagApi.mock';
import { createError } from '@/utils/error';

import type { ResourcePlacementApi as ResourcePlacementApiContract } from '../apis/ResourcePlacementApi';
import { getMockResource } from './resourceStore';

type MockTagTree = Awaited<ReturnType<typeof TagApi.getTagTree>>;

const personalGroupId = 'p_1';

const toMockTagInfo = (tagId: string, groupId: string, isPath = false) => ({
  groupId,
  tagName: tagId,
  tagDesc: null,
  tagIcon: null,
  tagColor: null,
  tagMetaInfo: null,
  tagCreator: null,
  isPath,
});

const personalBind = (resourceId: string) => {
  const resource = getMockResource(resourceId);
  resource.tagBinds ??= [];
  let bind = resource.tagBinds.find((item) => item.groupId === personalGroupId);
  if (!bind) {
    bind = {
      groupId: personalGroupId,
      primaryTagId: 'tag-root',
      aiBillingApproved: false,
      tags: {},
    };
    resource.tagBinds.push(bind);
  }
  return bind;
};
const setPath = (ids: string[], tagId: string) => {
  for (const id of ids) {
    const bind = personalBind(id);
    const normalTags = Object.entries(bind.tags ?? {}).filter(
      ([key, tag]) => key !== bind.primaryTagId && !tag?.isPath
    );
    bind.primaryTagId = tagId;
    bind.tags = {
      ...Object.fromEntries(normalTags),
      [tagId]: toMockTagInfo(tagId, personalGroupId, true),
    };
  }
  return { resourceCount: ids.length };
};
const editResults = new Map<string, string>();
const groupTagIds = (resourceId: string, groupId: string) => {
  const bind = getMockResource(resourceId).tagBinds?.find((item) => item.groupId === groupId);
  const primary = bind?.primaryTagId;
  return [...new Set([...(primary ? [primary] : []), ...Object.keys(bind?.tags ?? {})])];
};

export const getMockCourseResourceOrder = (groupId: string, tagId: string) => {
  const meta = findMockTag(groupId, tagId)?.tagMetaInfo;
  const order: unknown = meta && JSON.parse(meta)?.resourceOrder;
  const positions = new Map<string, number>();
  if (Array.isArray(order)) {
    order.forEach((id, index) => {
      if (typeof id === 'string') positions.set(id, index);
    });
  }
  return positions;
};

export const ResourcePlacementApi: typeof ResourcePlacementApiContract = {
  getCourseOutlineBindings: async ({ resourceIds, groupId }) =>
    Object.fromEntries(resourceIds.map((id) => [id, groupTagIds(id, groupId)])),
  editCourseOutline: async (req) => {
    const fingerprint = JSON.stringify(req);
    const existing = editResults.get(req.requestId);
    if (existing === fingerprint) return null;
    if (
      existing ||
      req.placements.some(
        (op) =>
          JSON.stringify(groupTagIds(op.resourceId, req.groupId)) !==
          JSON.stringify(op.expectedTagIds)
      )
    )
      throw createError({ source: 'api', code: 5328 });
    for (const { resourceId, sourceTagId, targetTagId } of req.placements) {
      if (sourceTagId && targetTagId && sourceTagId !== targetTagId) {
        await ResourcePlacementApi.moveResourcesInGroup({
          groupId: req.groupId,
          resourceSourceTagMap: { [resourceId]: sourceTagId },
          targetTagId,
        });
      } else if (sourceTagId && !targetTagId) {
        await ResourcePlacementApi.unmountResourcesToGroup({
          groupId: req.groupId,
          resourceSourceTagMap: { [resourceId]: sourceTagId },
        });
      } else if (targetTagId && !sourceTagId) {
        await ResourcePlacementApi.mountResourcesToGroup({
          groupId: req.groupId,
          resourceIds: [resourceId],
          targetTagId,
        });
      }
    }
    const tags = (await TagApi.getTagTree({ groupId: req.groupId })).flatMap(
      function flatten(tag): MockTagTree {
        return [tag, ...tag.children.flatMap(flatten)];
      }
    );
    for (const order of req.orders) {
      const tag = tags.find((item) => item.tagId === order.tagId);
      const existingMeta = tag?.tagMetaInfo ? JSON.parse(tag.tagMetaInfo) : {};
      await TagApi.changeTag({
        groupId: req.groupId,
        targetTagId: order.tagId,
        tagMetaInfo: JSON.stringify({ ...existingMeta, resourceOrder: order.orderedResourceIds }),
      });
    }
    editResults.set(req.requestId, fingerprint);
    return null;
  },
  setPersonalResourcesPathTag: async ({ resourceIds, targetPathTagId }) =>
    setPath(resourceIds, targetPathTagId),
  movePersonalResourcesToTrash: async ({ resourceIds }) => setPath(resourceIds, 'tag-trash'),
  replacePersonalNormalTags: async ({ resourceIds, normalTagIds }) => {
    for (const id of resourceIds) {
      const bind = personalBind(id);
      bind.tags = Object.fromEntries(
        [...normalTagIds, bind.primaryTagId ?? 'tag-root'].map((key) => [
          key,
          toMockTagInfo(key, personalGroupId, key === bind.primaryTagId),
        ])
      );
    }
    return { resourceCount: resourceIds.length };
  },
  mountResourcesToGroup: async ({ resourceIds, groupId, targetTagId }) => {
    for (const id of resourceIds) {
      const resource = getMockResource(id);
      resource.tagBinds ??= [];
      let bind = resource.tagBinds.find((item) => item.groupId === groupId);
      if (!bind) {
        bind = {
          groupId,
          primaryTagId: targetTagId,
          aiBillingApproved: false,
          tags: {},
        };
        resource.tagBinds.push(bind);
      }
      (bind.tags ??= {})[targetTagId] = toMockTagInfo(targetTagId, groupId);
    }
    return { resourceCount: resourceIds.length };
  },
  unmountResourcesToGroup: async ({ groupId, resourceSourceTagMap }) => {
    for (const [id, tagId] of Object.entries(resourceSourceTagMap)) {
      const resource = getMockResource(id);
      const bind = resource.tagBinds?.find((item) => item.groupId === groupId);
      if (!bind) continue;
      if (bind.primaryTagId === tagId)
        resource.tagBinds = resource.tagBinds?.filter((item) => item !== bind);
      else if (bind.tags) delete bind.tags[tagId];
    }
    return { resourceCount: Object.keys(resourceSourceTagMap).length };
  },
  moveResourcesInGroup: async ({ groupId, resourceSourceTagMap, targetTagId }) => {
    for (const [id, tagId] of Object.entries(resourceSourceTagMap)) {
      const bind = getMockResource(id).tagBinds?.find((item) => item.groupId === groupId);
      if (!bind) continue;
      bind.tags ??= {};
      delete bind.tags[tagId];
      bind.tags[targetTagId] = toMockTagInfo(targetTagId, groupId);
      if (bind.primaryTagId === tagId) bind.primaryTagId = targetTagId;
    }
    return { resourceCount: Object.keys(resourceSourceTagMap).length };
  },
};

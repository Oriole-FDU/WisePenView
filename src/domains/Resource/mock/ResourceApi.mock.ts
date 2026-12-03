import { mockPage, mockResponse } from '@/domains/_shared/mock/response';

import type { ResourceItemApi as ResourceItemApiContract } from '../apis/ResourceApi';
import { getMockCourseResourceOrder } from './ResourcePlacementApi.mock';
import { getMockResource, mockResources } from './resourceStore';
import { simulateGlobalSearch } from './searchMockData';

export const ResourceItemApi: typeof ResourceItemApiContract = {
  getResourceBaseInfo: ({ resourceId }) => Promise.resolve(getMockResource(resourceId)),
  listResources: (params) => {
    const rows = [...mockResources.values()].filter((resource) => {
      if (
        params.resourceType &&
        resource.resourceType?.toUpperCase() !== params.resourceType.toUpperCase()
      )
        return false;
      const bind = resource.tagBinds?.find((item) =>
        params.groupId ? item.groupId === params.groupId : item.groupId.startsWith('p_')
      );
      if (!bind) return false;
      if (!params.tagIds?.length) return true;
      const hasTag = (id: string) => Object.hasOwn(bind.tags ?? {}, id);
      return params.tagQueryLogicMode === 'OR'
        ? params.tagIds.some(hasTag)
        : params.tagIds.every(hasTag);
    });
    if (params.sortBy === 'NAME')
      rows.sort(
        (a, b) =>
          a.resourceName.localeCompare(b.resourceName) * (params.sortDir === 'DESC' ? -1 : 1)
      );
    if (params.sortBy === 'TAG_RESOURCE_ORDER' && params.groupId && params.tagIds?.[0]) {
      const positions = getMockCourseResourceOrder(params.groupId, params.tagIds[0]);
      rows.sort(
        (a, b) =>
          (positions.get(a.resourceId) ?? Number.MAX_SAFE_INTEGER) -
            (positions.get(b.resourceId) ?? Number.MAX_SAFE_INTEGER) ||
          b.createTime - a.createTime ||
          a.resourceId.localeCompare(b.resourceId)
      );
    }
    return mockResponse(
      mockPage(
        rows.map((resource) => getMockResource(resource.resourceId)),
        params
      )
    );
  },
  renameResource: async ({ resourceId, newName }) => {
    getMockResource(resourceId).resourceName = newName;
    return null;
  },
  removeResources: async ({ resourceIds }) => {
    resourceIds.forEach((id) => mockResources.delete(id));
    return null;
  },
  changeResourceActionPermission: async ({
    resourceId,
    overrideGrantedActions,
    specifiedUsersGrantedActions,
  }) => {
    const resource = getMockResource(resourceId);
    if (overrideGrantedActions !== undefined)
      resource.overrideGrantedActions = Object.entries(overrideGrantedActions ?? {}).flatMap(
        ([groupId, grantedActions]) =>
          grantedActions === null ? [] : [{ groupId, groupInfo: null, grantedActions }]
      );
    if (specifiedUsersGrantedActions !== undefined)
      resource.specifiedUsersGrantedActions = Object.entries(
        specifiedUsersGrantedActions ?? {}
      ).map(([userId, grantedActions]) => ({
        userId,
        grantedActions,
        userInfo: {
          nickname: `示例用户 ${userId}`,
          username: null,
          avatar: null,
          identityType: null,
          realName: null,
          campusNo: null,
          email: null,
          mobile: null,
        },
      }));
    return null;
  },
  globalSearch: (params) => mockResponse(simulateGlobalSearch(params, mockResources)),
};

import { GROUP_TYPE, type IGroupService } from '@/domains/Group';
import type { IResourceService } from '@/domains/Resource';
import { RESOURCE_SORT_BY, RESOURCE_SORT_DIR, TAG_QUERY_LOGIC_MODE } from '@/domains/Resource';
import type { IResourceInteractionService } from '@/domains/ResourceInteraction';
import { type ITagService, TAG_META_SCHEMA, type TagTreeNode } from '@/domains/Tag';
import { createError, FRONTEND_CLIENT_ERROR, isWisePenError } from '@/utils/error';

import { CourseServicesMap } from '../mapper/CourseServices.map';
import { getCourseMetadata, getCourseOutlineRootId } from '../model/courseMetadata';
import { editCourseOutlineResources } from './courseOutlineEdit';
import type {
  ICourseService,
  ListCourseMembersRequest,
  ListMyCoursesRequest,
  UpdateCourseRequest,
} from './index.type';

const unavailable = async (..._args: unknown[]): Promise<never> => {
  throw createError({ code: FRONTEND_CLIENT_ERROR.COURSE_SERVICE_UNAVAILABLE, source: 'client' });
};

const COURSE_RESOURCE_PAGE_SIZE = 50;

const wasRejected = (error: unknown): boolean =>
  isWisePenError(error) && (error.meta?.httpStatus === 400 || error.meta?.httpStatus === 403);

const creationPending = () =>
  createError({ code: FRONTEND_CLIENT_ERROR.COURSE_CREATION_PENDING, source: 'client' });

const findTag = (nodes: TagTreeNode[], tagId: string): TagTreeNode | undefined => {
  for (const node of nodes) {
    if (node.tagId === tagId) return node;
    const child = findTag(node.children ?? [], tagId);
    if (child) return child;
  }
  return undefined;
};

const parseCourseResourceCursor = (cursor?: string): number => {
  if (!cursor) return 1;
  const page = Number(cursor);
  if (!Number.isInteger(page) || page < 1) {
    throw createError({
      code: FRONTEND_CLIENT_ERROR.VALIDATION,
      source: 'client',
      meta: { field: 'cursor' },
    });
  }
  return page;
};

interface CourseServicesDeps {
  groupService: IGroupService;
  resourceInteractionService: IResourceInteractionService;
  resourceService: IResourceService;
  tagService: ITagService;
}

/** Course 是高级组的前端聚合视图，不拥有独立 API。 */
export const createCourseServices = (deps: CourseServicesDeps): ICourseService => {
  const { groupService, resourceInteractionService, resourceService, tagService } = deps;

  const listMyCourses = async ({ page, size }: ListMyCoursesRequest) => {
    const data = await groupService.fetchGroupList({
      groupRoleFilter: 'ALL',
      groupType: GROUP_TYPE.ADVANCED,
      page,
      size,
    });
    return {
      list: data.groups.map(CourseServicesMap.mapGroupToCourseSummary),
      total: data.total,
      page: data.page,
      size: data.size,
    };
  };

  const getCourseDetail = async (courseId: string) => {
    const group = await groupService.fetchGroupInfo(courseId);
    if (group.groupType !== GROUP_TYPE.ADVANCED) {
      throw createError({
        code: FRONTEND_CLIENT_ERROR.COURSE_NOT_FOUND,
        source: 'client',
        meta: { courseId },
      });
    }
    const role = await groupService.fetchMyRoleInGroup(courseId);
    return CourseServicesMap.mapGroupToCourseDetail(group, role);
  };

  const findCreatedGroupId = async (requestId: string): Promise<string | undefined> => {
    for (let page = 1; ; page += 1) {
      const result = await groupService.fetchGroupList({
        groupRoleFilter: 'MANAGED',
        groupType: GROUP_TYPE.ADVANCED,
        page,
        size: 50,
      });
      const group = result.groups.find(
        (item) => getCourseMetadata(item.groupMetaInfo)?.createRequestId === requestId
      );
      if (group || !result.hasMore) return group?.groupId;
    }
  };

  const createCourse: ICourseService['createCourse'] = async (params, progress) => {
    if (!progress.courseId) {
      if (progress.groupSubmitted) {
        progress.courseId = await findCreatedGroupId(params.requestId);
        if (!progress.courseId) throw creationPending();
      } else {
        const metadata = CourseServicesMap.serializeCourseMeta(params);
        progress.groupSubmitted = true;
        try {
          progress.courseId = await groupService.createGroup(
            {
              groupName: params.name,
              groupType: GROUP_TYPE.ADVANCED,
              groupDesc: params.description,
              groupMetaInfo: {
                ...metadata,
                course: { ...getCourseMetadata(metadata), createRequestId: params.requestId },
              },
            },
            { initializeResourcePermissions: false }
          );
        } catch (error) {
          if (wasRejected(error)) progress.groupSubmitted = false;
          throw error;
        }
      }
    }

    const groupId = progress.courseId;
    if (!progress.permissionsReady) {
      await groupService.initializeGroupResourcePermissions(groupId);
      progress.permissionsReady = true;
    }

    const group = await groupService.fetchGroupBaseInfo(groupId);
    const courseMeta = getCourseMetadata(group.groupMetaInfo);
    if (
      group.groupType !== GROUP_TYPE.ADVANCED ||
      courseMeta?.createRequestId !== params.requestId
    ) {
      throw creationPending();
    }

    const tags = await tagService.getRawTagTree(groupId, { refresh: true });
    const knownRootId = getCourseOutlineRootId(group.groupMetaInfo);
    if (knownRootId) {
      if (!findTag(tags, knownRootId)) throw creationPending();
      return groupId;
    }
    let rootId = tags.find((tag) => tag.tagMetaInfo?.createRequestId === params.requestId)?.tagId;
    if (!rootId) {
      if (progress.rootSubmitted) throw creationPending();
      progress.rootSubmitted = true;
      try {
        rootId = await tagService.addTag({
          groupId,
          tagName: '大纲内容',
          tagMetaInfo: { schema: TAG_META_SCHEMA, createRequestId: params.requestId },
        });
      } catch (error) {
        if (wasRejected(error)) progress.rootSubmitted = false;
        throw error;
      }
    }

    await groupService.editGroup({
      groupId,
      groupName: group.groupName,
      groupDesc: group.groupDesc,
      groupCoverUrl: group.groupCoverUrl ?? '',
      groupType: group.groupType,
      groupMetaInfo: {
        ...group.groupMetaInfo,
        course: { ...courseMeta, outlineRootTagId: rootId },
      },
    });
    return groupId;
  };

  const updateCourse = async (params: UpdateCourseRequest): Promise<void> => {
    const group = await groupService.fetchGroupInfo(params.courseId);
    await groupService.editGroup({
      groupId: params.courseId,
      groupName: params.name,
      groupDesc: params.description,
      groupCoverUrl: params.coverUrl ?? group.groupCoverUrl,
      groupType: GROUP_TYPE.ADVANCED,
      groupMetaInfo: CourseServicesMap.serializeCourseMeta(params, group.groupMetaInfo),
    });
  };

  const deleteCourse = async (courseId: string): Promise<void> => {
    await groupService.deleteGroup({ groupId: courseId });
  };

  const getCourseOutline: ICourseService['getCourseOutline'] = async ({
    courseId,
    outlineRootTagId,
  }) => {
    if (!outlineRootTagId) return { status: 'unconfigured', nodes: [] };
    const tags = await tagService.getRawTagTree(courseId, { refresh: true });
    const outlineRoot = findTag(tags, outlineRootTagId);
    if (!outlineRoot || outlineRoot.groupId !== courseId) {
      return { status: 'missing', nodes: [] };
    }
    return {
      status: 'ready',
      nodes: CourseServicesMap.mapCourseOutlineNodes(outlineRoot.children ?? []),
    };
  };

  const readOutlineSections = async (groupId: string): Promise<Map<string, TagTreeNode>> => {
    const [rootId, tags] = await Promise.all([
      tagService.getGroupOutlineRootId(groupId),
      tagService.getRawTagTree(groupId, { refresh: true }),
    ]);
    const root = rootId ? findTag(tags, rootId) : undefined;
    const sections = new Map<string, TagTreeNode>();
    const collect = (nodes: TagTreeNode[]) => {
      for (const node of nodes) {
        if (node.tagName.trim().startsWith('.')) continue;
        sections.set(node.tagId, node);
        collect(node.children ?? []);
      }
    };
    collect(root?.children ?? []);
    return sections;
  };

  const loadCourseOutlineResources: ICourseService['loadCourseOutlineResources'] = async ({
    courseId,
    nodeId,
    cursor,
  }) => {
    const page = parseCourseResourceCursor(cursor);
    const result = await resourceService.getGroupResources({
      groupId: courseId,
      page,
      size: COURSE_RESOURCE_PAGE_SIZE,
      sortBy: RESOURCE_SORT_BY.UPDATE_TIME,
      sortDir: RESOURCE_SORT_DIR.DESC,
      tagIds: [nodeId],
      tagQueryLogicMode: TAG_QUERY_LOGIC_MODE.AND,
      includeMyInteraction: true,
    });
    const resolvedPage = Math.max(1, result.page || page);
    const resolvedTotal = Math.max(0, result.total || 0);
    const resolvedTotalPage = Math.max(0, result.totalPage || 0);
    const hasMore =
      resolvedTotalPage > 0
        ? resolvedPage < resolvedTotalPage
        : resolvedPage * COURSE_RESOURCE_PAGE_SIZE < resolvedTotal;
    return {
      list: CourseServicesMap.mapCourseOutlineResourceNodes(result.list, nodeId),
      total: resolvedTotal,
      ...(hasMore ? { nextCursor: String(resolvedPage + 1) } : {}),
    };
  };

  const getCourseHome: ICourseService['getCourseHome'] = async (course) => {
    const outline = await getCourseOutline(course);
    return {
      progress: CourseServicesMap.calculateCourseOutlineProgress(outline.nodes),
      pendingAssignments: [],
      announcements: [],
    };
  };

  const getCourseOutlineEditor: ICourseService['getCourseOutlineEditor'] = async (course) => {
    const outline = await getCourseOutline(course);
    return CourseServicesMap.mapCourseOutlineEditorNodes(outline.nodes);
  };

  const createCourseOutlineSection: ICourseService['createCourseOutlineSection'] = async ({
    courseId,
    parentId,
    name,
  }) => {
    let targetParentId = parentId;
    if (!targetParentId) {
      const group = await groupService.fetchGroupInfo(courseId);
      targetParentId = CourseServicesMap.parseCourseMeta(group.groupMetaInfo).outlineRootTagId;
      if (!targetParentId) {
        throw createError({
          code: FRONTEND_CLIENT_ERROR.COURSE_NOT_FOUND,
          source: 'client',
          meta: { courseId },
        });
      }
    }
    return tagService.addTag({ groupId: courseId, parentId: targetParentId, tagName: name });
  };

  const listCourseMembers = async ({ courseId, page, size }: ListCourseMembersRequest) => {
    const groupMembers = await groupService.fetchGroupMembers(courseId, page, size);
    return {
      members: groupMembers.members.map(CourseServicesMap.mapGroupMemberToCourseMember),
      total: groupMembers.total,
    };
  };

  return {
    listMyCourses,
    getCourseDetail,
    getCourseHome,
    listCourseAnnouncements: unavailable,
    getCourseOutline,
    loadCourseOutlineResources,
    setResourceRead: ({ resourceId }) => resourceInteractionService.recordResourceRead(resourceId),
    listCourseMembers,
    createCourse,
    updateCourse,
    deleteCourse,
    getCourseOutlineEditor,
    createCourseOutlineSection,
    renameCourseOutlineSection: ({ courseId, nodeId, name }) =>
      tagService.updateTag({ groupId: courseId, targetTagId: nodeId, tagName: name }),
    updateCourseOutlineSectionDescription: ({ courseId, nodeId, description }) =>
      tagService.updateTag({ groupId: courseId, targetTagId: nodeId, tagDesc: description }),
    deleteCourseOutlineSection: ({ courseId, nodeId }) =>
      tagService.removeTags({ groupId: courseId, targetTagIds: [nodeId] }),
    reorderCourseOutlineSections: ({ courseId, orderedNodeIds }) =>
      tagService.reorderSiblingTags({ groupId: courseId, orderedTagIds: orderedNodeIds }),
    editOutlineResources: (request) =>
      editCourseOutlineResources(
        request,
        resourceService,
        () => readOutlineSections(request.groupId),
        (tag, resourceOrder) =>
          tagService.updateTag({
            groupId: request.groupId,
            targetTagId: tag.tagId,
            tagMetaInfo: { ...tag.tagMetaInfo, schema: TAG_META_SCHEMA, resourceOrder },
          })
      ),
    joinCourse: (params) => groupService.joinGroup(params),
    listCourseAssignments: unavailable,
    getCourseAssignment: unavailable,
    submitCourseAssignment: unavailable,
  };
};

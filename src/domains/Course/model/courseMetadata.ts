import { isPlainRecord } from '@/utils/type/typeGuards';

export const COURSE_META_SCHEMA = 'wisepen.course.v1';

export const getCourseMetadata = (groupMetaInfo: Record<string, unknown>) => {
  const meta = groupMetaInfo.course;
  return isPlainRecord(meta) && meta.schema === COURSE_META_SCHEMA ? meta : undefined;
};

export const getCourseOutlineRootId = (groupMetaInfo: Record<string, unknown>) => {
  const rootId = getCourseMetadata(groupMetaInfo)?.outlineRootTagId;
  return typeof rootId === 'string' && rootId.trim() ? rootId : undefined;
};

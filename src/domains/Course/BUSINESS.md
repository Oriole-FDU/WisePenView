# Course 领域业务知识

## 范围

Course 由 Group、Tag、Resource 和 ResourceInteraction 组成。Course entity 与服务只表示目前 UI 使用的聚合模型。

## 规则

- Course 清单只查询 `GROUP_TYPE.ADVANCED`；详情也会拒绝非 ADVANCED Group。角色映射为 Group `OWNER` → Course `TEACHER`、`ADMIN` → `ASSISTANT`、其余 → `STUDENT`。依据：[CourseServices](service/CourseServices.impl.ts) 的 `listMyCourses`、`getCourseDetail`、[CourseServicesMap](mapper/CourseServices.map.ts) 的 `mapGroupRole`、`mapGroupToCourseDetail`。
- Course metadata 放在 Group `groupMetaInfo.course`，schema 为 `wisepen.course.v1`；已知字段包括学期、类别、起讫日、大纲 root tag、学习目标、会议、评量与期末评量。序列化保留原 metadata 中未识别的 course 字段及其他 Group 顶层 metadata。依据：[CourseServicesMap](mapper/CourseServices.map.ts) 的 `COURSE_META_SCHEMA`、`parseCourseMeta`、`serializeCourseMeta`。
- 用户服务编排建课。重试须使用同一请求 ID 和原始资料，登记根标签成功后才返回课程 ID。依据：[CourseServices](service/CourseServices.impl.ts) 的 `createCourse`。
- 课程沿用已登记根标签 ID，根位于本组其他标签下时也按原 ID 读取。学习页先加载章节树，各章按页请求现有 Group resources；资源已读状态取自 `myInteraction.read`。`calculateCourseOutlineProgress` 只对传入的 RESOURCE 节点按唯一 resource ID 计算，同资源任一节点已读即计为已读；这不代表所有 caller 已加载完整资源。章节资源顺序写在 tag metadata 的 `resourceOrder`。依据：[CourseServices](service/CourseServices.impl.ts) 的 `getCourseOutline`、`loadCourseOutlineResources`、`editOutlineResources`、[CourseServicesMap](mapper/CourseServices.map.ts) 的 `mapCourseOutlineResourceNodes`、`calculateCourseOutlineProgress`。
- 目前 `getCourseHome` 只取得 `getCourseOutline` 的章节树，`mapCourseOutlineNodes` 仅产生 CHAPTER／SECTION，没有加载 RESOURCE 节点；因此此首页数据路径的已读数、资源总数与百分比均为零，不能当成真实课程资源或学习进度的统计。依据：[CourseServices](service/CourseServices.impl.ts) 的 `getCourseHome`、`getCourseOutline`、[CourseServicesMap](mapper/CourseServices.map.ts) 的 `mapCourseOutlineNodes`。
- 公告与作业 API 目前返回 `COURSE_SERVICE_UNAVAILABLE`；Course home 对公告及待办作业返回空集合。即使 UI 有公告／作业页面与暂存 entity，也不能视为此功能已接入正式服务。依据：[CourseServices](service/CourseServices.impl.ts) 的 `unavailable`、`getCourseHome`、`listCourseAnnouncements`、`listCourseAssignments`、`getCourseAssignment`、`submitCourseAssignment`。

- 小组资料编辑由用户服务保留已登记的根引用。资源服务拒绝会移除或移动根的结构操作，包括影响根的祖先操作。根的挂载权限在课程设置维护。
- 教师复合编辑按提交时的挂载和排序核对。部分写入后应用按原请求 ID 续作。冲突时读取实际结果，新的编辑需使用新请求 ID。

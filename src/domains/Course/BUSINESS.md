# Course 领域业务知识

## 范围

Course 由 Group、Tag、Resource 和 ResourceInteraction 组成。Course entity 与服务只表示目前 UI 使用的聚合模型。

## 规则

- Course 清单只查询 `GROUP_TYPE.ADVANCED`；详情也会拒绝非 ADVANCED Group。角色映射为 Group `OWNER` → Course `TEACHER`、`ADMIN` → `ASSISTANT`、其余 → `STUDENT`。依据：[CourseServices](service/CourseServices.impl.ts) 的 `listMyCourses`、`getCourseDetail`、[CourseServicesMap](mapper/CourseServices.map.ts) 的 `mapGroupRole`、`mapGroupToCourseDetail`。
- Course metadata 放在 Group `groupMetaInfo.course`，schema 为 `wisepen.course.v1`。编辑课程资料时保留已登记的根标签 ID、原有扩展字段及其他 Group metadata。见 [CourseServicesMap](mapper/CourseServices.map.ts)。
- 建课由前端串接建组、初始化权限、创建根标签和登记根 ID。页面用原请求 ID 查询已完成的步骤。建组或建根请求的结果无法确认时，重试先查询已有记录，避免重复创建。见 [CourseServices](service/CourseServices.impl.ts) 的 `createCourse`。
- 课程按原根 ID 读取章节树，即使根位于本组其他标签下。云盘移动或删除标签前会检查根及其祖先，混合批次通过标签检查后才提交资源变更。根的挂载权限在课程设置维护。
- 学习页先加载章节树，再通过现有接口按章读取资源，已读状态取自 `myInteraction.read`。有自定义顺序的章节首次展开时读完整章，按 tag metadata 的 `resourceOrder` 排序后再逐页显示。
- 教师复合编辑先核对现有挂载和排序，再依次提交挂载变更与排序。排序写入失败时保留已保存的挂载，原地重试会跳过已完成的步骤。发现结果与原快照冲突时先刷新，之后重新编辑。见 [courseOutlineEdit](service/courseOutlineEdit.ts)。
- 目前 `getCourseHome` 只取得 `getCourseOutline` 的章节树，`mapCourseOutlineNodes` 仅产生 CHAPTER／SECTION，没有加载 RESOURCE 节点；因此此首页数据路径的已读数、资源总数与百分比均为零，不能当成真实课程资源或学习进度的统计。依据：[CourseServices](service/CourseServices.impl.ts) 的 `getCourseHome`、`getCourseOutline`、[CourseServicesMap](mapper/CourseServices.map.ts) 的 `mapCourseOutlineNodes`。
- 公告与作业 API 目前返回 `COURSE_SERVICE_UNAVAILABLE`；Course home 对公告及待办作业返回空集合。即使 UI 有公告／作业页面与暂存 entity，也不能视为此功能已接入正式服务。依据：[CourseServices](service/CourseServices.impl.ts) 的 `unavailable`、`getCourseHome`、`listCourseAnnouncements`、`listCourseAssignments`、`getCourseAssignment`、`submitCourseAssignment`。

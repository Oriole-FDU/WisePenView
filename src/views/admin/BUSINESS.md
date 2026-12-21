# 共用管理工作流程业务知识

> Canonical owner：`src/views/admin`

## 范围

本文件拥有管理入口与页面边界，不为 guard 或未接线页面另建 owner。账号管理服务由 [Admin domain](../../domains/Admin/BUSINESS.md) 拥有；一般路由组织由 [routing 规范](../../../agent/docs/routing.md) 拥有。

## 入口与身份

- 管理路由与侧栏管理入口使用系统 `IDENTITY.ADMIN`，不是群组 ADMIN。guard 等待用户信息，非管理员导向 Chat；认证异常沿用既有 [Auth](../../domains/Auth/BUSINESS.md) 流程。此 gate 不证明后端授权，也不保证每次进页都绕过 [User 缓存](../../domains/User/BUSINESS.md) 刷新。依据：[AdminRouteGuard](guard/AdminRouteGuard/index.tsx)、[UserProfile](../../components/business/Sidebar/_common/footer/UserProfile/index.tsx)。

## 任务中心

- [任务中心](TaskCenter/index.tsx) 支持按任务 ID、类型和状态查询。列表与[详情](TaskCenter/_parts/TaskDetail/index.tsx) 仅在有活动任务且页面可见时自动刷新。完成数包括成功与失败。失败导出按失败状态逐页读取，执行中导出可能不包含后续失败项。
- [新建任务](TaskCenter/_parts/TaskEditor/index.tsx) 成功后打开服务端返回 ID 对应的详情，由管理员另行确认启动。状态允许的操作见[操作规则](TaskCenter/_common/model.ts)，执行语义由 [Admin 领域](../../domains/Admin/BUSINESS.md) 维护。
- [CSV 导入](TaskCenter/_common/csv.ts) 使用 UTF-8 模板，保留五列。用户名和 STUDENT 或 TEACHER 身份必填，真实姓名、学工号、邮箱可留空。文件内检查不替代服务端账号唯一性校验。页面不收集密码、不创建管理员，不提交认证声明。若服务端未配置默认密码，注册可能失败。
- 资源派生仅支持笔记和 Draw.io。由后端确定源类型，未指定版本时取创建时的最新版本。接收用户 ID 去重，目录按斜杠拆分并自动创建缺失目录。原始资源和目标用户以服务端校验为准。

## 尚未接线的管理能力

- 当前七页都只有 AdminPageHeader：[DataStatistics](DataStatistics/index.tsx)、[UserManagement](UserManagement/index.tsx)、[ResourceManagement](ResourceManagement/index.tsx)、[GroupManagement](GroupManagement/index.tsx)、[PermissionManagement](PermissionManagement/index.tsx)、[LogAudit](LogAudit/index.tsx)、[SystemSettings](SystemSettings/index.tsx)。导航与页面存在不代表具有统计、用户编辑、资源治理、权限管理或其他正式能力。
- 公告管理组件仍保留在 [AnnouncementManagement](AnnouncementManagement/index.tsx)，但未注册路由或导航，也不持有 API/service；数据、刷新和发布命令必须由未来已上线的后端 adapter 通过 Props 注入。
- 账号修改／reset 的 service 与 mock 限制由 [Admin domain](../../domains/Admin/BUSINESS.md) 拥有；不要以管理页标题或 mock 成功响应补写默认密码、原子性或正式后端能力。

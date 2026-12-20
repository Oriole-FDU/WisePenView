# Admin 领域业务知识

> Canonical owner：`src/domains/Admin`

## 范围

本文件拥有管理端账号和批量任务服务语义；管理入口由 [管理 workflow](../../views/admin/BUSINESS.md) 拥有。系统身份与账号资料由 [User](../User/BUSINESS.md)、会话由 [Auth](../Auth/BUSINESS.md)、个人通知由 [Message](../Message/BUSINESS.md) 拥有。

## 账号服务与能力边界

- 账号基本资料修改、profile 修改与重设密码是分别调用的 service 方法，不构成一次原子更新；重设时只在 caller 提供 newPassword 才送出，不由前端订出省略时的默认密码规则。服务存在不代表用户管理 UI 已接线或具备后端授权。依据：[createAdminServices](service/AdminServices.impl.ts)、[mapResetAdminUserPasswordRequest](mapper/AdminUserServices.map.ts)、[管理 workflow](../../views/admin/BUSINESS.md)。
- Admin mapper 沿用 User 的 enum 转换，不能另订系统身份或 status 的语义；管理服务的查询结果不等于一般登录会话或目前用户缓存。依据：[AdminUserServicesMap](mapper/AdminUserServices.map.ts)、[User](../User/BUSINESS.md)。

## 批量任务

- [任务服务](service/tasks.ts) 管理平台批量作业，和个人签到任务无关。创建只返回新任务 ID，每次请求都可能生成独立任务。请求结果不明确时先查列表，不自动重发。执行权限由服务端检查。
- [请求和响应契约](apis/AdminTaskApi.contract.ts) 中任务、任务项和用户 ID 均保留字符串。数量在 [Schema](apis/AdminTaskApi.schema.ts) 中由 Long 字符串转换为安全整数。任务项 [映射器](mapper/AdminTaskServices.map.ts) 只提取定位目标与执行结果所需的字段。注册任务不回显注册正文，不能将原始任务参数、凭据或整份结果写入日志。
- 暂停允许正在执行的任务项完成，暂停中仍可能直接完成整个任务。恢复只领取待执行项，失败项不会自动重试。软删除不会撤销已完成的注册或资源派生。操作入口与导入规则见[管理工作流](../../views/admin/BUSINESS.md)。

## Mock 限制

- Admin User mock 的修改与重设是 no-op，成功响应不验证持久化、账号修改或密码变更。依据：[AdminUserApi](mock/AdminUserApi.mock.ts)。
- [任务 Mock](mock/AdminTaskApi.mock.ts) 仅在内存中模拟状态流转。示例记录可用于查询、分页、暂停、恢复及失败导出，刷新页面会重置，不能验证用户创建、文件派生或鉴权。

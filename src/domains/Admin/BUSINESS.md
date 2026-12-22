# Admin 领域业务知识

> Canonical owner：`src/domains/Admin`

## 范围

本文件拥有管理端账号与集市审核服务语义；管理入口由 [管理 workflow](../../views/admin/BUSINESS.md) 拥有。系统身份与账号资料由 [User](../User/BUSINESS.md)、会话由 [Auth](../Auth/BUSINESS.md)、个人通知由 [Message](../Message/BUSINESS.md) 拥有。

## 账号服务与能力边界

- 账号基本资料修改、profile 修改与重设密码是分别调用的 service 方法，不构成一次原子更新；重设时只在 caller 提供 newPassword 才送出，不由前端订出省略时的默认密码规则。服务存在不代表用户管理 UI 已接线或具备后端授权。依据：[createAdminServices](service/AdminServices.impl.ts)、[mapResetAdminUserPasswordRequest](mapper/AdminUserServices.map.ts)、[管理 workflow](../../views/admin/BUSINESS.md)。
- Admin mapper 沿用 User 的 enum 转换，不能另订系统身份或 status 的语义；管理服务的查询结果不等于一般登录会话或目前用户缓存。依据：[AdminUserServicesMap](mapper/AdminUserServices.map.ts)、[User](../User/BUSINESS.md)。

## 集市审核

- [接口契约](apis/AdminMarketApi.contract.ts)的三个接口需要平台管理员身份。搜索只返回集市售卖快照，按资源、集市组与售卖版本区分同一资源的多份结果。高亮片段只作为文本展示。组 ID 保持原值，禁止加标签空间前缀。
- 详情只查询指定资源和组的当前售卖条件、权限、最近审核时间和说明，不包含完整文件、笔记内容或购买者信息。搜索索引异步更新，审核前须读取详情。
- [审核命令](entity/market.ts)携带详情中的售卖版本、原状态和有序档位 ID。同版本重新发布也可能修改档位。驳回或封禁要求非空说明。版本或条件冲突（5736）、售卖不存在（5711）及未知提交结果均不自动重试。提交成功后重新查列表。
- [集市模拟数据](mock/AdminMarketApi.mock.ts)只保留在当前页面内存，按资源和组同时定位，不能证明真实权限、索引同步或持久化。

## Mock 限制

- Admin User mock 的修改与重设是 no-op，成功响应不验证持久化、账号修改或密码变更。依据：[AdminUserApi](mock/AdminUserApi.mock.ts)。

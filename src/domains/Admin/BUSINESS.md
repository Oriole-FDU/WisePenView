# Admin 领域业务知识

> Canonical owner：`src/domains/Admin`

## 范围

本文件拥有管理端账号服务语义；管理入口由 [管理 workflow](../../views/admin/BUSINESS.md) 拥有。系统身份与账号资料由 [User](../User/BUSINESS.md)、会话由 [Auth](../Auth/BUSINESS.md)、个人通知由 [Message](../Message/BUSINESS.md) 拥有。

## 账号服务与能力边界

- 账号基本资料修改、profile 修改与重设密码是分别调用的 service 方法，不构成一次原子更新；重设时只在 caller 提供 newPassword 才送出，不由前端订出省略时的默认密码规则。管理操作依赖服务端管理员鉴权。依据：[createAdminServices](service/AdminServices.impl.ts)、[mapResetAdminUserPasswordRequest](mapper/AdminUserServices.map.ts)、[管理 workflow](../../views/admin/BUSINESS.md)。
- Admin mapper 沿用 User 的 enum 转换，不能另订系统身份或 status 的语义；管理服务的查询结果不等于一般登录会话或目前用户缓存。依据：[AdminUserServicesMap](mapper/AdminUserServices.map.ts)、[User](../User/BUSINESS.md)。

- 列表提供账号数据，详情接口只返回学籍与任职资料。筛选身份在查询参数中使用枚举名，写入账号和读取响应时使用数字编码。用户 ID 保持为字符串。新建用户返回 ID，初始密码未填写时省略该字段，由服务端处理。
- 账号和资料编辑各自只提交有变化的字段。切换为学生会清理职称，切换为教师会清理专业、班级、入学年份和学历层次。身份或状态改变以及重置密码会使目标用户已有会话失效。

## Mock 限制

- Mock 在本次页面会话内模拟创建、筛选、账号和资料更新。重载后恢复初始数据。重置密码仅模拟完成，不保存密码或修改会话。依据：[AdminUserApi](mock/AdminUserApi.mock.ts)。

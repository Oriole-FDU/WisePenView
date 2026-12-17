# User 业务知识

> Canonical owner：`src/domains/User`

## 范围

本文档维护当前用户资料、认证展示字段、邀请记录与反馈提交。认证发起和挑战由 [UserVerification](../UserVerification/BUSINESS.md) 拥有，任务与签到由 [UserTask](../UserTask/BUSINESS.md) 拥有，新手导览由 [UserTour](../UserTour/BUSINESS.md) 拥有；头像上传规则由 [Image](../Image/BUSINESS.md) 维护。

## 用户资料与认证

- `getUserInfo()` 返回侧栏等展示使用的精简字段，并按 service 闭包缓存五分钟；`forceRefresh` 绕过缓存并刷新该缓存。`getFullUserInfo()` 为账号页读取完整资料，不使用这份精简缓存。依据：[UserServices](service/UserServices.impl.ts)、[User](entity/user.ts)。
- 完整资料包含 `readonlyFields`，账号表单据此标记只读字段；账号资料与个人资料是两种更新请求。`updateUserInfo()` 只把实际传入字段映射到 `userInfo` 与 `userProfile`，并依次分别 PUT；两次请求不是原子操作，先成功的部分不会因后一次失败而自动回滚。账号与联系方式由只读展示列表呈现。依据：[数据映射](mapper/UserServices.map.ts)、[账号页](../../views/app/profile/Account/index.tsx)、[UserApi](apis/UserApi.ts)。
- `verificationMode` 表示认证方式，`verificationProviderCode` 表示认证提供方；例如校园身份认证方式可由 `FUDAN_UIS` 提供方标识。二者不可合并成同一认证状态。用户状态另由 `userStatus` 映射。依据：[User entity 与 enum](entity/user.ts)、[认证标签映射](../../views/app/profile/_components/Account/AccountHeader/verificationLabel.ts)、[User mapper](mapper/userEnum.mapper.ts)。

## 邀请与反馈

- 个人邀请码从完整用户资料的 `userProfile.inviteCode` 读取；邀请记录由 `/user/invite/listRecords` 分页提供，`BOUND` 与 `REWARDED` 是不同记录状态。奖励数额或后台结算时点不由前端推定。依据：[UserServices](service/UserServices.impl.ts)、[Invite entity](entity/invite.ts)、[User API](apis/UserApi.ts)。
- 提交反馈时，用户选择一种类型并填写正文、联系方式，可附一张图片。[UserServicesMap](mapper/UserServices.map.ts) 把选中的类型映射为五个布尔标记，图片地址为空时省略。本次后端的接口是 [WisePenCloud 的 PR #72](https://github.com/Oriole-FDU/WisePenCloud/pull/72)。

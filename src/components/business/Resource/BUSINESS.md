# 共用 Resource 组件业务知识

> Canonical owner：`src/components/business/Resource`

## 范围

本文件拥有跨页复用的收藏按钮、集合 picker 与资源内嵌 View；不另订 Resource 权限规则。共享数据由 [ResourceFavorite](../../../domains/ResourceFavorite/BUSINESS.md) 与 [Resource domain](../../../domains/Resource/BUSINESS.md) 拥有，集合页私有流程由 [收藏集合页](../../../views/app/drive/_components/FavoritesTab/BUSINESS.md) 拥有。

## 按钮与确认流程

- 收藏状态加载中、取消请求中或尚未取得状态时停用按钮。按下时只有一个集合会直接取消全部收藏；零个或多个集合才开 picker，不是有收藏就一律直接取消。依据：[ResourceFavoriteAction](ResourceFavoriteAction/index.tsx)。
- picker 同时取得集合清单与既有归属；切换只改本地 selectedIds，确认才提交完整归属。成功后读回目前归属、通知调用端并关闭；更新成功但读回失败仍属未完成流程，不可宣称回滚了前一次写入。依据：[useFavoriteCollectionPickerController](FavoriteCollectionPicker/useFavoriteCollectionPickerController.ts)、[完整归属规则](../../../domains/ResourceFavorite/BUSINESS.md)。
- 新建集合名称须 trim 后非空；建立成功先把集合加入本地选取并刷新清单，尚未替资源更新收藏。之后取消 picker 不会回滚已建立的集合。依据：[useFavoriteCollectionPickerController](FavoriteCollectionPicker/useFavoriteCollectionPickerController.ts)。
- 确认或新建集合期间不接受关闭；直接取消收藏成功后也会读回归属。调用端后续刷新失败会显示错误，不等于收藏写入失败或可撤销。依据：[useFavoriteCollectionPickerController](FavoriteCollectionPicker/useFavoriteCollectionPickerController.ts)、[ResourceFavoriteAction](ResourceFavoriteAction/index.tsx)。

## 内嵌资源 View

- `ResourceEmbed` 只接收笔记中的资源身份、类型和收起状态，按严格类型白名单选择 Document、Video 或 Questionnaire View；未知类型不落到 Document。收起时不挂载重型预览，展开时才加载。依据：[ResourceEmbed](ResourceEmbed/index.tsx)、[展示能力映射](resourceEmbedCapabilities.ts)。
- PDF/Office 与完整 PDF 资源页共享基础查看器，视频与完整视频资源页共享基础播放器；内嵌 View 不注册完整编辑器运行时，不创建侧栏或退出协商。依据：[PdfViewer](../../base/PdfViewer/index.tsx)、[VideoPlayer](../../base/VideoPlayer/index.tsx)。
- 问卷内嵌与完整问卷编辑器共享填写、分页、提交和结果 View；内嵌只读取当前问卷状态并提供资源外壳，不注册编辑器会话。收起后隐藏但不卸载填写 View，避免同一次填写中的本地答案丢失。依据：[QuestionnaireResourceEmbedView](ResourceEmbed/_parts/QuestionnaireResourceEmbedView/index.tsx)、[QuestionnaireFilling](../Questionnaire/QuestionnaireFilling/index.tsx)。
- 元信息请求只使用对应领域 Service，不新增通用资源接口，也不跨块缓存权限相关结果。领域返回类型与笔记保存类型不一致时降级为链接，不自动改路由。依据：[DocumentResourceEmbedView](ResourceEmbed/_parts/DocumentResourceEmbedView/index.tsx)、[VideoResourceEmbedView](ResourceEmbed/_parts/VideoResourceEmbedView/index.tsx)、[QuestionnaireResourceEmbedView](ResourceEmbed/_parts/QuestionnaireResourceEmbedView/index.tsx)。

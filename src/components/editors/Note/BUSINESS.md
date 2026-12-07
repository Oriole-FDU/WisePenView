# Note 编辑工作流程业务知识

> Canonical owner：`src/components/editors/Note`

## 范围

本文件拥有文字笔记的初始化、编辑、标题、导入、资源内嵌、AI Diff 与 Chat 桥接流程。共用资源服务、协同 session 与 signature 投影由 [Note domain](../../../domains/Note/BUSINESS.md) 拥有，不在此重复定义。

## 编辑、标题与退出

- connecting 或没有 EDIT 时 editor 只读；本地 Yjs 写保护等同步完成且没有 EDIT 时才启用，避免拦截 BlockNote 初始化。具 EDIT 的 disconnected 并非一律只读，不能将此例外扩大成完整离线能力保证。依据：[NoteEditorSession](CustomBlockNote/NoteEditorSession.tsx)。
- 标题与正文分别保存；标题以 500ms 防抖送出，trim 后空值使用未命名标题，旧请求不覆盖较新编辑的保存提示。头部状态优先顺序为标题 failed、正文 waiting、任一 saving、最后才 saved。依据：[NoteTitle](components/NoteTitle/index.tsx)、[resolveNoteHeaderSaveStatus](components/NoteWorkspace/noteWorkspaceModel.ts)。
- Note 自定义退出策略只协商尚未完成的图片工作，不承诺退出时 flush 标题或等待正文持久化；`hasUnsavedChanges` 与图片 `pendingWork` 不是同一状态。依据：[NoteWorkspace](components/NoteWorkspace/index.tsx)。

## 导入与 AI Diff

- Markdown 导入先建立资源，再把正文放入 tab-scope 内存待办，协同 ready 后才写入编辑器。成功与解析失败都消费待办，没有对已建立资源的回滚；不能把新建成功当成正文已导入。依据：[useMarkdownNoteImport](hooks/useMarkdownNoteImport.ts)、[usePendingNoteImportStore](_store/usePendingNoteImportStore.ts)、[useNoteEditorHydration](CustomBlockNote/runtime/useNoteEditorHydration.ts)。
- AI Diff 使用正文旁的 Yjs sidecar；接受／拒绝动作在同一 AI action origin 的 transaction 中更新正文与 sidecar，整块删除会清除子树的 sidecar。bulk review 只在有差异、compare 且可写时显示。依据：[applyNoteAiDiffAction](CustomBlockNote/engines/aiDiff/action.ts)、[removeBlockWithAiContent](CustomBlockNote/engines/aiDiff/action.ts)、[useNoteAiDiff](CustomBlockNote/runtime/useNoteAiDiff.ts)。
- AI Diff preview 使用 localOnly session，不连协同服务；预览灌入不能当成正式协同或后端保存证据。依据：[NoteEditorSession](CustomBlockNote/NoteEditorSession.tsx)、[useNoteEditorHydration](CustomBlockNote/runtime/useNoteEditorHydration.ts)。

## 内嵌资源

- `/文档` 只发起选择意图，确认后才把锚点 block 替换为 `resourceEmbed`；取消不写正文，锚点已删除时不改写到其他位置。依据：[ResourceEmbedPlugin](CustomBlockNote/plugins/ResourceEmbedPlugin/index.ts)、[ResourceEmbedPickerHost](CustomBlockNote/ui/_parts/ResourceEmbedPickerHost/index.tsx)。
- 正文只持久化 `resourceId`、`resourceType` 与 `collapsed`；名称、权限、预览地址等实时数据不进入 Yjs。block type 与三个字段是编辑器持久化契约，可打开链接由类型与 ID 重新生成。新插入资源默认展开，收起后才卸载重型预览；资源身份不完整时显示损坏块。依据：[resourceEmbedProtocol](_common/resourceEmbedProtocol.ts)。
- PDF 与 Office 统一由 DocumentService 提供 PDF 预览数据，视频由 MediaService 提供元信息和播放清单，问卷通过 QuestionnaireService 恢复填写状态；未知类型不猜测 Service，直接降级为稳定资源链接。依据：[ResourceEmbed](../../business/Resource/ResourceEmbed/index.tsx)、[展示能力映射](../../business/Resource/resourceEmbedCapabilities.ts)。
- 资源 View 接近可视区域后才挂载；问卷首次进入可视区后保持挂载，避免滚动离开时丢失填写状态。每个块独立请求并持有自己的元信息，不跨块缓存权限相关结果。依据：[useResourceEmbedVisibility](../../business/Resource/ResourceEmbed/_hooks/useResourceEmbedVisibility.ts)。

## Chat 与原文定位

- Note Chat provider 只在协同 connected 且正文 signature 不再 pending 时解除阻挡；选区以文字及 scope 写入 frontend state，不能把选区展示或前端可送出状态当成后端已消费的证据。依据：[createNoteChatStateProvider](NoteChatProtocol.ts)、[createNoteSelectionChatContext](NoteChatProtocol.ts)。
- 原文链接由 `wisepen://note/<id>#p_<blockId>` 协议解析；同一笔记只滚动，其他笔记先开启再定位。定位请求有 TTL 与重试期限，新请求会让旧定位停止；送出导航意图不保证目标 block 仍存在或一定能定位。依据：[parseNoteLinkUrl](noteLinkProtocol.ts)、[resolveNoteLinkAction](noteLinkProtocol.ts)、[createNoteExternalNavigationRequest](noteExternalNavigationModel.ts)、[useNoteExternalNavigationController](components/NoteWorkspace/useNoteExternalNavigationController.ts)。

## Note 专用批注桥接

- Note mapper 只接收 start／end 为非空字符串的 thread，其余过滤；真正能否解码及解析要交给 Yjs 锚点层。建立时以 composer retry key 作 externalAnchorId，写入 start／end 与引文；Note 桥接目前不送版本字段。依据：[mapThread](../../../domains/Note/mapper/NoteInlineCommentServices.map.ts)、[mapCreateRequest](../../../domains/Note/mapper/NoteInlineCommentServices.map.ts)。
- capture 要求非空选区、Yjs binding 与非空引文，以 Base64 编码 Yjs relative positions；结束点向左关联，避免边界后插入扩张批注。resolve 遇到无效编码、失效位置或零长度时返回 null，不保证永远可定位。依据：[captureInlineCommentDraft](CustomBlockNote/engines/inlineComments/relativePosition.ts)、[resolveInlineCommentAnchor](CustomBlockNote/engines/inlineComments/relativePosition.ts)。
- session 并行查询 active／resolved 两组数据，共用正在进行的 refresh；mutation 等既有 refresh 结束再刷新，建立结果未读到时再读一次，仍缺失才报错。只有首次加载显示 loading，后续刷新失败保留现有数据并显示 error。依据：[NoteInlineCommentSession](../../../domains/Note/session/NoteInlineCommentSession.ts)。
- 建立重试会先刷新，在目前 active 列表中找相同 externalAnchorId；回复重试只记录同一 session 已收到的 item ID，再刷新确认。回复请求未送 retry key，遗失建立响应、跨 session 或已移出 active 列表都不享有完整去重，不能宣称 exactly-once。依据：[NoteInlineCommentSession](../../../domains/Note/session/NoteInlineCommentSession.ts)、[mapAddItemRequest](../../../domains/Note/mapper/NoteInlineCommentServices.map.ts)。
- 装饰范围只来自 active threads；active 与 resolved 都可重新计算当前引文与位置。能解析的依文件位置排序，其余依更新／建立时间倒序；无法解析时保留原引文，不自行删除远程 thread。依据：[createInlineCommentExtension](CustomBlockNote/engines/inlineComments/extension.ts)、[NoteInlineCommentSession](../../../domains/Note/session/NoteInlineCommentSession.ts)。
- controller 每 8 秒轮询，选取 thread 会开侧栏并设置滚动目标；resolve 后清除对应 active ID，卸载销毁 session。这不是实时推送或跨用户一致性的保证。依据：[useNoteCommentsController](components/NoteWorkspace/useNoteCommentsController.ts)。
- Note 将共享面板的图片场景设为私有 Note 图片；面板操作与提交保留规则由 [共享批注面板](../../business/InlineComment/BUSINESS.md) 拥有，URL／私有读取限制只由 [Image](../../../domains/Image/BUSINESS.md) 拥有。依据：[NoteWorkspace](components/NoteWorkspace/index.tsx)。

## 尚未由前端证明的事项

保存提示文案、只读 UI、Yjs transaction 与 frontend state 不证明后端授权、正文持久化或跨请求原子性。图片的共用生命周期由 [Image](../../../domains/Image/BUSINESS.md) 拥有。

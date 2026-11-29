# 事件后续步骤沿事件链执行

本契约适用于组件、页面和行为 Hook 中由一次用户操作引出的后续步骤。它从 `codex/component-hook-contracts` 的第一项契约独立落地；其他 Hook 拆分、派生值、查询和外部同步治理继续单独推进。

## 责任与边界

- 删除、提交、发送等动作成功后的清理、刷新、关闭和跳转，由原事件处理函数、请求的 `onSuccess`，或共同父层提供的语义回调继续执行。
- 同一能力内的不变量由该能力完成；兄弟能力的协作在共同父层显式连接，例如向动作能力传入 `onDeleteSuccess`，由父层清理选中并刷新导航。
- 请求状态用于显示加载、错误和结果。不得写入完成标志、计数器、结果对象或 ref，再由 Effect 猜测发生了什么并调用另一项业务动作。
- 不为传递命令新增 store、版本号、事件总线或生命周期包装。仅把 Effect 搬进 Hook，或改为 `useUpdateEffect`、`useMount`，不会恢复事件链。
- `useApi` 的 `ready/refreshDeps`、分页 Hook 的重载依赖也属于消费者。写操作应由事件显式调用手动请求；不得先把目标写进 state，再依靠自动请求执行创建、删除或提交。随资源可见性记录阅读等业务不变量，需要单独说明触发语义，不能仅按服务方法名称判错。
- 编辑器的本地弹层、编辑意图不写入正文、节点属性或 Yjs 协同数据。可以沿插入事件或转换事务显式更新已有编辑器的本地交互状态，由视图直接呈现；不能再用 Effect 猜测意图、消费标志并写回正文。DOM 就绪后的测量与聚焦仍保留各自同步边界。
- 原有失败处理、取消与过期结果隔离继续生效。失败后不执行成功步骤，不把已被请求封装消费的错误重复上报，也不因刷新失败再次提交写操作。是否等待异步回调由现有调用契约决定，本项不统一改写 Promise 消费协议。

跨视图的数据失效通知、随查询条件变化的读取，以及 DOM、编辑器、连接和订阅的同步有自己的生命周期，不能仅凭出现 Effect 判错。需要 DOM 提交后的聚焦、测量、滚动和动画仍可由同步过程负责；要说明具体外部对象、输入和释放方式。不得把业务刷新藏在 DOM 同步之中。

## 正例与反例

反例：删除事件只写入标志，再由 Effect 执行后续流程。

```tsx
const [deleted, setDeleted] = useState(false);

const handleDelete = async () => {
  await actions.deleteSelected();
  setDeleted(true);
};

useEffect(() => {
  if (!deleted) return;
  selection.clear();
  navigation.refresh();
}, [deleted, selection, navigation]);
```

正例：同一次操作的后续步骤由共同父层显式编排。

```tsx
const handleDelete = async () => {
  await actions.deleteSelected();
  selection.clear();
  navigation.refresh();
};
```

删除成功、清理选中和刷新属于同一次用户操作。反例拆散了触发链，第二次写入相同的 `true` 也不能表达又一次删除成功；正例在成功后直接继续。失败处理仍遵循 [错误契约](error.md)，不能把仅供显示的请求状态当成跨能力命令总线。

使用请求 Hook 时，成功回调也是事件链的一部分：

```tsx
const deletion = useApi(deleteSelected, {
  manual: true,
  onSuccess: () => {
    selection.clear();
    navigation.refresh();
  },
});

const handleDelete = () => deletion.run();
```

以上是结构示意，实际参数、权限和错误消费沿用已有服务与请求封装。不要为了照搬示例新增公共抽象。

## 生产参考

- `src/components/business/Drive/TableDrive/index.tsx`：组合根通过 `handleNodeActionSuccess` 连接动作、选中清理和导航刷新。
- `src/components/business/Chat/index.tsx`：共同父层将会话通知交给发送能力；发送被接受后直接通知会话能力刷新新会话列表，不监听展示状态判断发送是否发生。

Chat 的发送接受与流完成是不同时间点。现有发送入口接受后即清理输入上下文；列表通知沿同一条接受链执行，不等待整轮流完成，也不把流失败误称为发送成功。新建会话的待通知标记按会话 ID 消费；切换会话、重复发送和迟到通知不能刷新错误会话。

## 静态门禁

`lint/event-chain.js` 的 `wisepen/no-event-effect-relay` 通过 [公共契约入口](lint.md) 登记为 `event-chain` 专题。默认级别为 `error`，由既有 `pnpm lint`、预推送和 CI 执行，不另建扫描脚本。

```bash
pnpm lint:event-chain
pnpm lint
```

规则只阻止可以在单文件内追踪的完成标志中继：

1. React `useState` 创建布尔标志。
2. 本文件内可追踪到 setter 的异步函数在 `await` 后直接调用 setter 写入布尔值。
3. Effect 读取该标志，并直接调用后续函数；只重置标志或通过 `ref.current` 调用的形态不报告；后者必须人工确认是真实外部同步，不得把业务命令换成 ref 调用来规避检查。
4. Effect 不包含资源释放返回值；含释放的同步过程留给人工审查，不能据此认定业务命令合法。

根据实际 import 绑定识别 React Effect、ahooks 生命周期包装，以及命名别名、命名空间、静态属性和局部 const 转发；同名普通函数和参数遮蔽不误报。Effect 的具名本地函数也参与检查。没有路径白名单、整文件豁免或存量总数基线。

这是有限的结构检查，不能证明所有事件链都正确。跨文件状态、请求 Hook 的 `loading/data`、计数器、对象载荷、ref、间接函数调用、任意控制流和自定义生命周期包装仍需人工沿调用链审查；不得以未命中为理由引入这些旁路。布尔状态初始化、setter 更新函数和复杂 Promise 链也不在本轮静态证明范围内。React Hooks 的调用合法性与依赖完整性仍由现有规则检查。

## Review 与迁移验收

### 如何做语义审核

lint 是结构门禁，AI 与人工 Review 必须补做因果和所有权判断。零命中、依赖完整、存在 cleanup 或写了“不可替代原因”都不能作为审核完成的证据。

1. **先盘点消费者，再反查生产者。** 查 React Effect、ahooks 生命周期和项目自定义包装；同时查 `ready/refreshDeps/reloadDeps`、请求 `loading/data`、store 订阅、ref、文档属性和版本号。按实际 import 绑定识别别名，具名回调和跨 Hook 调用继续展开，不止搜索 `useEffect` 字面量。
2. **画出真实触发链。** 对候选记录 `事件入口 → 状态/协议写入 → 消费者 → 实际调用` 的文件与行号。找全写入者、复位者和读取者，确认字段是否参与渲染，还是只为启动下一步。请求的 `onSuccess` 和 `await` 后续本身属于事件链。
3. **确认触发语义和所有者。** 问后续步骤为何执行：某次操作已完成，还是当前对象必须与外部系统持续保持一致？前者沿事件继续，同一能力内部维护不变量，兄弟能力由共同父层连接。不要只因读取来源是 store、路由或编辑器，就把人为设计的命令中转叫作“外部同步”。
4. **用反事实检查重复与误触发。** 同值再次写入能否表达第二次操作？批处理会否合并命令？重新挂载、回退、协同更新、撤销会否重新执行？失败、切换对象、取消或卸载后，迟到结果是否执行了错误对象的后续动作？区分代码可证明的行为和需要运行态复现的风险。
5. **验证保留同步的必要性。** 写明具体外部对象、输入、时机与释放方式。DOM 聚焦、测量、滚动要指出目标为何尚未挂载；路由阻塞要覆盖历史导航；跨视图失效要追踪生产者、订阅者及其生命周期，确认消费者只是重新读取数据，未夹带写入、跳转、toast 或其他业务命令。把业务步骤和真正需要等待的同步拆开，不能机械把整个 Effect 搬到点击回调。
6. **按证据分类并闭环。** 分为已确认违规、待核实候选、合法同步和其他契约问题。已确认项给出原链路、原因、所有者与修改方向；候选写明缺哪项证据；保留项给出实际同步理由。修复后反向搜索旧字段、方法、Effect 和所有调用点，检查是否仅换了包装或中转载体。

审查记录至少包含：范围与提交、候选位置、触发链、判定和理由、迁移结果、验证命令、未验证场景与剩余风险。扫描文件数、生命周期调用数是覆盖入口统计，不是缺陷数，更不能证明全工程没有遗漏。不要把临时盘点脚本或逐组件自测加入仓库；方法留在本契约，结果写入 PR 或交付记录。

### 本次迁移验收

- 语义审核覆盖实际触发链与隐藏包装，不以 lint 清零代替审核；保留项和候选都有证据。
- 按原契约保留失败、重复操作、取消、卸载和对象切换行为；删除失去用途的标志、Effect、方法和公开字段。
- 有真实外部同步时保留同步边界，不能为了清零诊断提前执行依赖 DOM 的步骤。
- 文档、规则、生产迁移和门禁分开提交；规则先用于盘点，迁移后升为阻塞，不长期停留在 warning。
- 一次性规则探针留在仓库外，覆盖正反例、别名、遮蔽、重复操作和失败路径；不为本项新增逐业务常驻测试。

### 语义审核发现的迁移样例

- 侧栏新建笔记：旧链路是 `handleCreateNode → setNoteTarget → useApi.ready/refreshDeps → createNote → openResource`。目标没有展示用途，也不需要等待 DOM。改成事件调用手动请求并传入目标，成功回调继续打开资源，删除中转 state 与复位逻辑。
- 块级、行内公式：旧链路是插入/转换写入 `autoEdit/autoOpenEdit` → 节点视图 Effect → 进入编辑并写回正文复位。改成菜单事件或本地转换事务显式建立编辑器私有编辑会话，视图按会话呈现草稿；正文只保留公式内容。会话随文档位置映射，删除目标或关闭时失效，不从远程同步、撤销或历史属性恢复 UI 意图。定位和聚焦继续在 DOM 就绪后执行。
- 对照保留：批注定位和侧栏焦点恢复依赖布局提交；路由退出协调依赖 blocker 协议；会话列表刷新属于跨视图数据失效。应分别检查其真实输入与生命周期，不能因为本批保留就永久豁免。

依据：React 的 [你可能不需要 Effect](https://react.dev/learn/you-might-not-need-an-effect) 中事件处理与计算链的区分，以及 [将事件与 Effect 分开](https://react.dev/learn/separating-events-from-effects)。

## 本批迁移记录

- 基线：从 `main@0c80c3ad` 建立 `refactor/event-chain`，参考分支为 `codex/component-hook-contracts@112d8159`。先提交文档，再实现 warning 规则，再迁移生产调用，最后升为 error。
- 首次盘点：`9ae0b38b` 加入待提交规则、生产迁移前运行 `pnpm lint:event-chain` 为 0 命中。该扫描仅覆盖上文的布尔标志结构；不把它解释为全仓不存在拆散的事件链。
- 人工沿调用链确认 Chat 的旧链路为 `turn.hasRenderableChatContent -> Chat Effect -> session.syncNewSessionHistoryRefresh`。该字段包含用户消息，不能解释成服务端已经完成响应。迁移为 `turn.send -> onSendAccepted(sessionId) -> session.notifySendAccepted`，删除旧 Effect、公开状态和只服务该状态的模型文件。
- 保留边界：NoteWorkspace 的批注定位 Effect 负责侧栏布局提交后的编辑器滚动；资源面板的关闭后焦点恢复也依赖 DOM 提交，均不在本批改成同步业务调用。会话列表的跨视图失效订阅继续沿现有协议执行。
- 规则探针 20 项通过，覆盖反例、事件正例、具名回调、别名、命名空间、生命周期包装、遮蔽、DOM ref 和资源释放。源码函数配依赖桩的事件链探针 16 项通过，覆盖发送接受、重复通知、创建失败、发送守卫、会话切换、卸载与流失败；不等同于 React 挂载或页面运行态验证。
- `pnpm lint` 通过：0 error、358 条既有 warning；`pnpm typecheck`、`pnpm build:app`、`git diff --check` 通过；构建保留既有包体积 warning。升为 error 后，`pnpm lint:event-chain` 为 0 命中，默认项目 ESLint 配置对删除反例报 1 条 error。未启动 dev、mock 或浏览器，未验证真实流响应、侧栏刷新时序和页面交互。

### 2026-11-29 语义审核与继续收紧

- 审核基线：`refactor/event-chain@00dc25ee`。在 ESLint 扫描的 1613 个源码文件范围内（不含生成的 `_shadcn`），盘点 98 个文件中的 150 处生命周期调用：95 处 `useEffect`、10 处 `useLayoutEffect`、14 处 `useMount`、31 处 `useUnmount`。逐项阅读回调，反查可疑生产者，并补查自动请求的 `ready/refreshDeps/reloadDeps`；这些数量只描述入口覆盖。
- 确认并迁移上述三处：侧栏新建笔记的对象状态中转、块级公式和行内公式的文档命令标志。三处在原事件链规则下均为 0 命中；本轮完善语义审核方法与生产实现，未把模糊推断扩为阻塞 lint。
- 保留项有不同的同步对象：批注定位和侧栏焦点恢复等待布局提交；退出协调消费路由 blocker，需覆盖历史导航；表格选择同步编辑器选区；课程与资源面板维护 URL、异步能力和权限的不变量；Drawio 向 iframe 映射保存显示；会话和钱包刷新版本连接不同视图的数据读取；草稿缓存、查询与资源 URL 各自承担存储或资源生命周期。钱包刷新协议是否冗余留给状态契约审查，未将它认定为本项违规，也不将保留结论视为永久豁免。
- `pnpm lint` 通过：0 error、357 条 warning。删除两处命令中继 Effect，新增一处稳定 DOM ref 的 `useMemoizedFn` warning：BlockNote 节点注册需要稳定引用，同时需要读取最新的 `contentRef`；代码保留原因，没有新增禁用规则。`pnpm typecheck`、`pnpm build:app`、`pnpm test`（49 项）、`pnpm check:api-contracts`（154 个契约）和 `git diff --check` 通过；构建仍有包体积 warning。
- 仓库外一次性探针通过：11 项使用实际源代码和 ProseMirror 事务，覆盖本地会话隔离、草稿不入正文、位置映射、删除关闭、只读、重复打开与旧回调、序列化重载、空/非空转换、多块转换、模拟 ySync metadata 和 ProseMirror 撤销重做；另有 5 项源码函数配依赖桩的侧栏探针，覆盖初始化不创建、直接创建并打开、同目标重复调用、创建失败和缺失资源 ID。未新增常驻测试或临时扫描脚本。
- 未验证浏览器中的弹层、焦点和真实请求并发，也未验证真实双客户端 Yjs 协同；metadata 探针不等同于协同运行态验证。静态审核和上述检查不能证明全工程没有其他遗漏。

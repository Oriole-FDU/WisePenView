# 组件 Hook 与 Effect 契约

本规范收束组件逻辑的组织方式：阅读组件能看出能力和数据流，阅读 Hook 能找到一条完整行为链，阅读 Effect 能确认它在同步什么外部对象。适用于组件、页面、共享 Hook 和领域会话；复杂组件的拆分细节见 [component-controller.md](component-controller.md)。

## 一、原则

1. **按触发原因放置逻辑。** 点击、提交、成功后的刷新沿事件链执行；渲染可计算的值直接计算；只有与 React 外部系统同步才需要 Effect。
2. **按行为所有权抽取 Hook。** 状态、派生、请求、事件、错误和资源释放共同维护同一组不变量时，由一个能力拥有。一个 Hook 可以只服务一个组件，不必等到复用时才抽取。
3. **组件保留组合，复杂细节进入能力。** 顶层表达有哪些能力、如何连接、如何渲染。简单的控件 state、轻量派生和短事件适配可以留在组件，不为每个变量创建 Hook。
4. **抽取后必须形成边界。** 搬进一个总 Hook、把所有 handler 集中到一个文件，或用 `useMount` 代替 `useEffect`，都不能解决状态和触发原因混乱。
5. **静态检查只证明静态事实。** lint 可以定位 Effect 原语、检查 Hook 调用和依赖；它不能证明职责内聚、请求竞态正确或资源释放完整。

## 二、逻辑放置契约

| 逻辑                                     | 所有者与写法                                                                              | 不接受的替代写法                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 用户发起的提交、删除、跳转               | 对应事件或能力的意图方法；成功后继续调用后续步骤                                          | 写入 `submitted`，由另一个 Effect 监听后提交或弹提示           |
| 过滤、权限、数量、菜单等派生             | 渲染期普通计算，复杂规则用普通函数                                                        | 额外 state 加 Effect 写回                                      |
| 随查询条件变化的接口请求                 | `useApi`、`useApiPagination`、`useApiInfiniteScroll` 的现有参数与就绪契约                 | Effect 手写首查，再叠一套刷新、错误提示和请求状态              |
| 连接、订阅、计时器、第三方实例、DOM 同步 | 具名的同步能力 Hook，内部持有原生 Effect 和对应释放逻辑；已有合适能力优先复用             | 组件散落注册／释放，或通用 `useMount(fn)`、`useEffectOnce(fn)` |
| 外部可订阅状态的快照                     | 现有 store selector，或 `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` | 组件维护一份镜像 state，再用 Effect 订阅并同步                 |
| 切换业务对象后的整组局部状态复位         | 明确状态属于对象还是视图；需要独立实例时由共同父层设置业务 `key`                          | 一律监听 id 后逐项 `setState`；为消除 Effect 无条件添加 `key`  |
| 跨能力协作                               | 共同父组件中的短语义回调                                                                  | controller 监听另一个 controller 的状态猜测它刚完成什么        |

查询契约的参数、缓存和错误语义以现有请求封装为准，本规范不引入第二套查询协议。异步命令仍由事件触发；使用请求 Hook 不意味着命令可以在渲染时自动执行。

`key` 会同时重建子树、焦点、草稿和请求所有权，属于行为决策，不能作为纯机械迁移。DOM 测量得到的布局状态、异步结果和计时器输出也不能因“可以算出来”而直接删除。

## 三、组件 Hook 的输入、输出与依赖

### 责任与命名

- Hook 必须实际依赖 React Hook 或其他自定义 Hook。普通计算命名为 `getXxx` / `resolveXxx`，返回事件函数的普通工厂命名为 `createXxxHandler`；无 Hook 不代表函数没有副作用。
- 名字描述具体能力，如 `usePickerSelection`、`useDesktopWindowState`；不要新增接收任意回调和依赖数组的生命周期包装。
- 不要求所有 Hook 都有 state，也不要求所有 Hook 都返回对象。读取 Context 并收窄公开能力的短 Hook 可以有价值。
- 组件私有 Hook 就近放置，按组件目录契约使用 `_hooks`；跨 owner 的复用必须先确认共同归属，不因文件里用了 Hook 就提升到 `src/hooks`。本专题不顺带迁移存量目录。

### 输入与状态所有权

- 输入只包含该能力所需的数据和语义回调，不传整个父 Props 或兄弟 controller 的完整返回对象。
- Hook 拥有其行为状态，调用方通过 `selectItem`、`saveDraft` 等方法表达意图。不要把 state 放在组件，把 setter 传进 Hook，再返回同义 setter 包装。
- 直接控件绑定可以暴露 setter；若同时需要维护多项约束，提供一次完成该转换的意图方法。
- 领域规则调用 service，跨组件共享状态消费现有 store；不能为了抽取组件逻辑复制规则或创建隐式全局状态。

### 输出与组合

- 只返回 UI 或共同父层需要的状态、派生结果和动作；不默认返回完整请求对象、内部 ref、缓存容器或 Effect Event。
- 多个能力在调用点保留命名空间，如 `navigation.enterFolder()`、`selection.clear()`。短小 Hook 的几个返回值可以直接解构，不按字段数机械判错。
- 展示组件接收自己的最小数据与事件接口，不用 `ReturnType<typeof usePageController>` 接收整个页面 controller。
- 兄弟行为由共同父层编排。父 Hook 可以组合专属 I/O 子 Hook，不能仅凭两个文件都叫 Controller 就判断为兄弟耦合。
- 纯映射不包装成 Hook；也不为了减少行数删除真正的能力投影、上下文访问边界或第三方适配。

## 四、外部同步 Hook 的 Effect 契约

一个保留的 Effect 应能在代码中回答：

| 问题             | 必须明确的内容                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------- |
| 同步谁           | 具体外部对象，如浏览器事件源、编辑会话、面板实例或本轮计时器                             |
| 何时重建或更新   | 完整的响应式输入；输入变化时旧同步为何应停止、新同步为何应开始                           |
| 如何释放         | 本轮创建的资源在输入变化和卸载时由本轮 cleanup 释放；不能误释放后续实例                  |
| 如何处理迟到结果 | 取消、请求标识或失效标记如何阻止旧任务覆盖当前状态；仅设置“组件已卸载”不足以隔离对象切换 |

具体要求：

- 每个 Effect 表达一个独立同步过程，使用完整依赖；需要不同触发条件的过程分别拥有生命周期。
- 创建和释放相同资源保持成对、就近；需要注册对象时，cleanup 捕获本轮对象，不依赖可能已被替换的 `ref.current`。
- setup → cleanup → setup 必须仍然正确。不能通过“只执行一次”的 ref 守卫跳过重建，也不能在渲染、state 初始化器或 `useMemo` 中创建需要释放的外部资源。
- 优先默认 `useEffect`；确实必须在绘制前测量或写入布局时才使用 `useLayoutEffect`。换成后者不改变依赖、所有权和释放要求。
- 依赖问题调整数据流解决，不用删依赖、禁用规则、深比较或稳定回调把真实输入藏起来。对象可以在 Effect 内构造时，避免仅为依赖创建缓存对象。
- `useEffectEvent` 只承接同步过程中的非响应式通知：回调需要读最新值，但该值变化不应重建同步。连接 id、查询参数、目标实例等决定同步身份的输入必须留在依赖中。
- Effect Event 只在所属 Effect 的流程和回调中调用，不传给组件或其他 Hook，不用来包装全部 Effect、事件处理器或响应式输入。其返回值不放进依赖数组。
- 依赖检查不能被中文说明代替。复杂同步可以注释外部对象、同步输入和释放策略；注释不产生 lint 豁免。

## 五、正例与反例

以下为聚焦边界的代码片段，省略不相关的 import、类型和 JSX；Hook 调用片段均位于组件或对应的自定义 Hook 中。每组按“反例 → 正例 → 判断依据”阅读。示意能力会明确说明，不代表仓库已经提供同名 API；生产参考只用于定位对应写法，不表示整份文件均已满足本规范。

### 1. 事件后续步骤沿事件链执行

反例：删除事件只写入标志，再由 Effect 猜测并执行后续流程。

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

判断依据：删除成功、清理选中和刷新属于同一次用户操作。反例拆散了触发链，第二次写入同一个 `true` 也不能表达又一次删除成功；正例在成功后直接继续。实际失败处理仍遵循现有错误契约，不把仅供显示的请求状态当成跨能力命令总线。

生产参考：`src/components/business/Drive/TableDrive/index.tsx` 在组合根连接导航、交互和动作能力。

### 2. 派生值在渲染中计算

反例：选中数量和可确认状态分别存为 state，再通过 Effect 保持一致。

```tsx
const [selectedIds, setSelectedIds] = useState<string[]>([]);
const [count, setCount] = useState(0);
const [canConfirm, setCanConfirm] = useState(false);

useEffect(() => {
  setCount(selectedIds.length);
  setCanConfirm(selectedIds.length > 0);
}, [selectedIds]);
```

正例：只保存选中值，数量和可确认状态直接派生。

```tsx
const [selectedIds, setSelectedIds] = useState<string[]>([]);
const count = selectedIds.length;
const canConfirm = count > 0;
```

判断依据：三个值只有一个数据来源，不需要额外的同步过程。这里的数量只是数组长度；DOM 测量结果、异步返回值和计时输出不满足这个前提，不能照此删除。

生产参考：`src/hooks/usePickerSelection.ts` 拥有选中 state，并在渲染中计算 `count` 和 `canConfirm`。

### 3. 普通计算不使用 Hook 命名

反例：没有调用任何 Hook 的普通计算仍使用 `use` 前缀。

```tsx
function useCanConfirm(selectedIds: readonly string[]) {
  return selectedIds.length > 0;
}
```

正例：相同计算保留为普通函数，简单调用点也可直接计算。

```tsx
function getCanConfirm(selectedIds: readonly string[]) {
  return selectedIds.length > 0;
}
```

判断依据：是否为 Hook 取决于是否依赖 React Hook 或其他自定义 Hook，不取决于函数是否复杂、是否服务组件。调用 `useTranslation` 或 Context 的能力即使没有本地 state，也仍可是真正的 Hook；没有 Hook 的事件处理器工厂也不能因此被当作纯函数。

生产参考：`src/components/business/Group/MemberList/Modals/memberEditGuard.ts` 的 `getMemberEditGuard` 根据成员、角色和选项计算编辑条件。

### 4. 完整行为拥有状态，展示组件消费最小接口

下面假设“进入编辑时清空选中”是编辑模式自身维护的不变量。

反例：state 留在组件，Hook 只包装 setter；展示 Props 又绑定整个 controller。

```tsx
function useEditMode(setEditing: (value: boolean) => void) {
  return { start: () => setEditing(true) };
}

// 组件内部：调用方仍要记得同时清理选中。
const [editing, setEditing] = useState(false);
const [selectedIds, setSelectedIds] = useState<string[]>([]);
const editMode = useEditMode(setEditing);
const handleStart = () => {
  setSelectedIds([]);
  editMode.start();
};

// 展示层：即使只用到两个字段，也依赖整个页面输出。
interface SelectionToolbarProps {
  controller: ReturnType<typeof useMemberPageController>;
}
```

正例：一项能力拥有相关状态和状态转换，父组件仅传展示区域所需的数据与事件。

```tsx
function useMemberEditing() {
  const [editing, setEditing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const start = () => {
    setSelectedIds([]);
    setEditing(true);
  };

  return { editing, selectedIds, start, setSelectedIds };
}

interface SelectionToolbarProps {
  editing: boolean;
  selectedCount: number;
  onStart: () => void;
}

// 共同父组件内部：将能力输出映射为展示 Props。
const memberEditing = useMemberEditing();
const toolbar = (
  <SelectionToolbar
    editing={memberEditing.editing}
    selectedCount={memberEditing.selectedIds.length}
    onStart={memberEditing.start}
  />
);
```

判断依据：进入编辑的约束有一个所有者，展示层也不会随页面 controller 的其他字段变化而扩大依赖。`setSelectedIds` 可以服务选择控件的直接绑定；如果它还需维护其他约束，则继续收窄为意图方法。如果选中能力需要独立变化，应保持两个能力，由共同父层编排，不能只为了合并文件强行归为一组。

这是结构示意，`useMemberPageController`、`SelectionToolbar` 和 `useMemberEditing` 不是要求新增的仓库 API。

### 5. 查询交给现有请求协议

下面以分页查询小组成员为例，`groupId` 为已经解析完成的有效小组 id。

反例：Effect 直接请求，并自行维护列表、loading 和错误分支。

```tsx
const [members, setMembers] = useState<GroupMember[]>([]);
const [loading, setLoading] = useState(false);

useEffect(() => {
  setLoading(true);
  groupService
    .fetchGroupMembers(groupId, currentPage, pageSize)
    .then((result) => setMembers(result.members))
    .catch((error) => notifyError(error))
    .finally(() => setLoading(false));
}, [groupId, currentPage, pageSize, groupService]);
```

正例：同一个请求协议拥有参数变化、请求状态和错误消费。

```tsx
const groupService = useGroupService();
const membersQuery = useApiPagination(
  async ({ current, pageSize }) => {
    const { members, total } = await groupService.fetchGroupMembers(groupId, current, pageSize);
    return { list: members, total };
  },
  { defaultPageSize: 5, refreshDeps: [groupId] }
);

const members = membersQuery.data?.list ?? [];
const loading = membersQuery.loading;
// 页码及分页事件继续消费 membersQuery.pagination。
```

判断依据：反例复制了一套查询协议，旧请求也可能迟到后覆盖新页面。正例复用项目请求封装；此例不声明按组缓存，也不承诺切换时清空旧数据或传输层自动中止。就绪条件、缓存、保留旧结果和竞态策略仍按具体场景确认。删除等异步命令由事件触发，不因为使用了请求 Hook 就变成自动查询。

生产参考：`src/components/business/Group/MemberList/index.tsx` 中的 `useApiPagination` 调用。

### 6. 外部状态消费订阅快照

反例：在组件里手写一份桌面全屏状态镜像。

```tsx
const [fullScreen, setFullScreen] = useState(false);

useEffect(() => {
  setFullScreen(window.desktop?.isFullScreen() ?? false);
  return window.desktop?.onFullScreenChange(() => {
    setFullScreen(window.desktop?.isFullScreen() ?? false);
  });
}, []);
```

正例：具名能力 Hook 通过订阅与快照协议读取外部状态。

```tsx
// 放在模块作用域，保持订阅函数稳定。
const subscribe = (listener: () => void): (() => void) =>
  window.desktop?.onFullScreenChange(listener) ?? (() => undefined);

const getSnapshot = (): boolean => window.desktop?.isFullScreen() ?? false;

function useDesktopFullScreen() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
```

判断依据：反例虽然返回了取消订阅函数，仍在重新实现“读取快照与订阅保持一致”的协议，并先以 `false` 渲染。正例由统一订阅协议管理，`subscribe` 返回本次订阅的取消函数，快照是可比较的稳定布尔值。对象快照需要在数据未变化时保持身份，不能每次读取都无条件创建新对象。

生产参考：`src/hooks/useDesktopWindowState.ts`；示例中的 `useDesktopFullScreen` 只突出其中的订阅部分。

### 7. 资源创建、输入变化与释放归同一能力

下面假设一个第三方连接 API：`createConnection(roomId)` 创建连接，实例提供 `connect()` / `disconnect()`。它是同步生命周期示意，不代表仓库存在这个 API。

反例：用生命周期包装固定首次输入，cleanup 又读取可能已被替换的共享 ref。

```tsx
const connectionRef = useRef<Connection | null>(null);

useMount(() => {
  connectionRef.current = createConnection(roomId);
  connectionRef.current.connect();
});
useUnmount(() => connectionRef.current?.disconnect());
```

正例：具名能力以连接身份为输入，每轮 Effect 捕获并释放本轮实例。

```tsx
function useRoomConnection(roomId: string) {
  useEffect(() => {
    const connection = createConnection(roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);
}
```

判断依据：`roomId` 变化后应关闭旧连接并创建新连接；卸载和重复 setup / cleanup 也必须成对。正例的 Effect 对应一个具体外部生命周期；只把反例搬到 `useRoomConnection` 中仍不满足契约。如果连接回调会写入 React 状态，还需隔离过期回调；本例不声称仅靠 disconnect 就证明所有异步竞态正确。

### 8. 同步输入与完成通知分开

下面把面板尺寸同步缩成“下一帧写入尺寸并通知完成”，省略生产代码的插值动画。`panel` 是已就绪的第三方实例，`size` 是目标尺寸，`onComplete` 只观察完成，不决定尺寸同步是否重建。

反例：把普通通知回调也作为同步输入；父组件重新创建回调会取消并重排尺寸写入。

```tsx
useEffect(() => {
  const frame = window.requestAnimationFrame(() => {
    panel.resize(size);
    onComplete?.();
  });
  return () => window.cancelAnimationFrame(frame);
}, [panel, size, onComplete]);
```

正例：保留决定同步身份的输入，非响应式通知读取最新闭包。

```tsx
const onCompleteEvent = useEffectEvent(() => onComplete?.());

useEffect(() => {
  const frame = window.requestAnimationFrame(() => {
    panel.resize(size);
    onCompleteEvent();
  });
  return () => window.cancelAnimationFrame(frame);
}, [panel, size]);
```

判断依据：这里回调变化不应重新触发尺寸同步，但完成时应使用最新回调。反例在“回调变化确实要求重新同步”的其他场景未必错误，先确认通知与同步输入的业务区别，再决定是否采用正例。`panel`、`size` 仍留在依赖中，cleanup 仍取消本轮帧；不能把整个同步过程包进 Effect Event 后删掉这些依赖，也不能为了消除 warning 改成 `useMount`。

生产参考：`src/hooks/useResizablePanelSize.ts`。Effect Event 取代的是回调 → ref 的中间同步，不代表尺寸同步 Effect 本身可以删除。

## 六、Lint 契约与可证明范围

`lint/hooks.js` 通过公共契约入口登记 `hooks` 专题，`wisepen/effect-boundary` 统一输出 warning：

- React 的 `useEffect`、`useLayoutEffect`、`useInsertionEffect`。
- ahooks 的 `useMount`、`useUnmount`、`useUpdateEffect`、`useUpdateLayoutEffect`、`useAsyncEffect`、`useDeepCompareEffect`、`useDeepCompareLayoutEffect`。
- 基于实际 import 绑定识别命名别名、默认／命名空间访问、静态字符串属性、局部 const 转发和命名空间解构；ahooks 支持 `es` / `lib` 的默认深层导入。
- 同名普通函数、被参数遮蔽的同名变量不因名字相同而报告。动态属性、可变变量转发、跨模块再导出和任意运行时数据流不在该解析器的证明范围内，不得以这些方式规避规范。

warning 表示需要按本契约审查，不能直接等同于违规。真实同步 Hook 也会命中，不维护基于路径、后缀或注释的“已证明正确”白名单。原来的 `wisepen/no-use-effect` 由这一专题替换，避免一边禁止原语、一边推荐隐藏原语的生命周期包装。

React 原生的 `rules-of-hooks`、`exhaustive-deps` 及现有 React Hooks 推荐规则继续由 `pnpm lint` 执行。调用标准 React Hook 时保留其标准名称，以便依赖检查识别；本专题的别名定位不代表依赖分析也支持所有别名。自定义 Hook 的公开参数不要接收原始 Effect callback／deps 组合。

```bash
pnpm lint
pnpm lint:hooks
```

`lint:hooks` 只筛选本专题诊断，命中 warning 也返回 1；存量迁移完成前它是盘点入口，不作为全仓新增零告警门禁，也不替代完整 React 依赖检查。全项目仍按既有 error / warn 严重级别决定 CI 结果。新增代码遵守本契约；保留原语应说明具体同步边界。

静态检查尚不能证明：Hook 的职责内聚、setter 是否承担多项不变量、对象变化是否应该重建组件、注册优先级、焦点时序、连接重建及异步竞态。这些必须沿真实调用链审查，不能靠函数名、字段数或 lint 通过认定完成。

## 七、存量收束顺序

先分类再迁移，每批围绕一种写法。规范与 lint、纯路径／符号迁移、改变所有权或时序的实现分别提交。只有能够用 AST 与导入解析证明路径或符号映射之外没有变化的迁移，才称为机械迁移；删除 Effect、添加 `key`、调整依赖和改用 Effect Event 均需要语义审查。

以下是 `9917973f` 的静态抽查 TODO，不是已验证缺陷列表，也不是通过全量删 Effect 来清零告警的任务：

| 待收束写法                     | 入口                                                                         | 下一步必须确认                                                          |
| ------------------------------ | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 重复清空查询数据               | `src/views/app/drive/_components/FavoritesTab/hooks/useFavoriteResources.ts` | 父层集合 key 的实例隔离、迟到分页结果、刷新行为，再判断能否删除重复复位 |
| 挂载时写回可派生值             | `src/views/app/auth/NewPassword/index.tsx`                                   | token 缺失及同页 query 变化的提交语义，再决定派生方式                   |
| 挂载时裸请求                   | `src/components/business/Sidebar/_common/footer/UserProfile/index.tsx`       | 认证就绪、退出／换账号、错误和迟到响应归属，不能只换成 `ready`          |
| 事件、请求和计时器混合         | `src/views/app/drive/_components/UploadQueueTab/useUploadQueue.ts`           | 首次请求、轮询重叠、完成项保留时长和释放归同一能力                      |
| 渲染创建 Object URL、卸载释放  | `src/components/base/Input/CommentInput/index.tsx`                           | 资源创建与释放配对，图片替换、提交、失败保留和卸载均有所有者            |
| 展示 Props 依赖整个 controller | `src/components/editors/skill/components/SkillActionDialogs.tsx`             | 收窄成弹窗所需数据与事件，避免绑住整个工作区输出                        |
| 待确认意图与转换流程分散       | `src/components/editors/skill/controllers/useSkillNavigationController.ts`   | 与草稿 controller 的状态归属，以及保存／丢弃／继续操作不变量            |

迁移验收至少覆盖输入变化、卸载与重建、失败、迟到结果和多实例；有资源时覆盖释放和重复 setup。未进行运行态验证时必须明确记录，不能把静态检查或机械等价当作交互正确性证明。

## 八、依据

- React：[复用自定义 Hook 的逻辑](https://react.dev/learn/reusing-logic-with-custom-hooks)，以明确用途封装能力，避免自定义生命周期包装。
- React：[你可能不需要 Effect](https://react.dev/learn/you-might-not-need-an-effect)，区分派生计算、事件和外部同步。
- React：[将事件与 Effect 分开](https://react.dev/learn/separating-events-from-effects)，区分响应式同步与非响应式通知。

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

## 五、例子

### 事件链完整拥有后续步骤

```tsx
// 删除成功、清理选中和刷新属于同一次用户操作。
const handleDelete = async () => {
  await actions.deleteSelected();
  selection.clear();
  navigation.refresh();
};
```

不要引入 `deleted` state，再在 Effect 中监听它来清理和刷新。实际失败处理由现有错误契约承担；上例的后续步骤只在删除成功后执行。

生产参考：`src/components/business/Drive/TableDrive/index.tsx` 在组合根连接导航、交互和动作能力。参考其数据流，不照搬 controller 数量，也不把已有的所有 setter 输出视为规范范例。

### 普通派生与真正的 Hook

`src/components/business/Group/MemberList/Modals/memberEditGuard.ts` 的 `getMemberEditGuard` 由成员、角色和选项直接计算编辑条件，无须使用 `use` 前缀。

`src/hooks/usePickerSelection.ts` 则拥有选中 state，并在渲染中计算 `count`、`canConfirm`，没有再为它们创建 state 和同步 Effect。它的 `setValue` 服务直接的选择控件绑定；需要多项状态联动时应进一步收敛为意图方法。

### 外部状态使用订阅快照

`src/hooks/useDesktopWindowState.ts` 把事件订阅与快照读取交给 `useSyncExternalStore`：

```tsx
const subscribe = (listener: () => void): (() => void) =>
  window.desktop?.onFullScreenChange(listener) ?? (() => undefined);

const getSnapshot = (): boolean => window.desktop?.isFullScreen() ?? false;

// 在 useDesktopWindowState 内调用，派生值继续在渲染时计算。
const fullScreen = useSyncExternalStore(subscribe, getSnapshot, () => false);
```

`subscribe` 返回本次订阅的取消函数，快照为可比较的稳定值。不要每次 `getSnapshot` 都无条件创建新对象；对象快照需在数据没有变化时保持身份。

### 同步输入与完成通知分开

生产参考：`src/hooks/useResizablePanelSize.ts`。

- 面板、目标尺寸、启用状态和动画参数决定是否重新同步。
- `onComplete` 只是完成时的通知；父组件重新创建回调不应中断动画，但完成时应调用最新回调。
- Effect 负责尺寸同步及取消本轮动画帧；`useEffectEvent` 读取最新完成回调，替代“另一个 Effect 先把回调同步到 ref”的中间链。

```tsx
const onCompleteEvent = useEffectEvent(() => onComplete?.());

// 以下是尺寸同步 Effect 内完成分支的片段。
const finish = () => {
  frameRef.current = window.requestAnimationFrame(() => {
    frameRef.current = null;
    onCompleteEvent();
  });
};
```

这里保留一个真实外部同步 Effect 是合理的。换成 `useMount` 会丢失尺寸变化后的同步，给它套一层任意回调包装也不会改善资源所有权。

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

# React、Hooks 与 TypeScript 规范

本规范用于所有 React 组件、页面、Hooks 和相关 TypeScript 代码。

## 一、通用编码

- 不要在函数组件中使用 `this`。
- 所有函数组件必须返回有效 React 节点，例如 JSX、`null`、字符串。
- 组件定义名使用大驼峰。
- 组件实例变量、Props、普通变量使用小驼峰。
- Refs 使用 `React.createRef()`、`useRef()` 或回调 ref，禁止字符串 ref。
- 事件处理函数以 `handle` 或 `on` 开头，例如 `handleSubmit`、`onClick`。

## 二、Hooks

- 只在最顶层调用 Hooks，不在循环、条件判断或嵌套函数中调用。
- 只在 React 函数组件或自定义 Hooks 中调用 Hooks。
- 自定义 Hook 必须以 `use` 开头，并采用小驼峰，例如 `useFetchData`。
- 依赖数组必须精确。若确实不能包含某依赖，必须用中文注释解释原因。
- 不要用 `useEffect` 计算派生状态，能在渲染时计算就直接计算。

## 三、副作用治理

项目禁止直接使用 `useEffect` 组织业务逻辑。`wisepen/no-use-effect` 会把所有 `useEffect` 和 `React.useEffect` 调用标记为 warning，注释、标记或说明不能豁免。

优先方案：

- 用户操作触发的逻辑及其成功后续步骤沿事件链执行，兄弟能力由共同父层显式编排；不得通过完成标志与 Effect 传递业务命令。规则与范例见 [事件链契约](component-event-chain.md)。
- 接口请求副作用使用 `@/hooks/useApi`、`useApiPagination` 或 `useApiInfiniteScroll`，默认错误提示在 wrapper 内统一处理；非接口型异步任务可继续使用 `ahooks` 的原生 hook。
- 写操作通过事件显式运行 `manual: true` 的请求；不能把目标或完成状态写入 state，再用请求 Hook 的自动依赖中转命令。查询、阅读记录和外部同步按真实触发语义判断，审核步骤见 [事件链语义审核](component-event-chain.md#如何做语义审核)。
- 生命周期语义使用 `useMount`、`useUnmount` 或已有领域 Hook。
- 订阅、长连接、协同会话等复杂逻辑优先封装为领域 Hook。

处理要求：

- 新代码不得新增 `useEffect`，也不得使用 wrapper、alias 或 `React.useEffect` 绕过检查。
- 已有调用先作为 warning 暴露，按事件驱动、渲染期派生、`useApi`、生命周期 Hook 或领域 Hook 逐步迁移。
- 不把用途说明写到“不可替代原因”里来换取例外；该字段不再具有审批或豁免作用。
- 禁止使用 `useUpdateEffect` 规避首次执行；它仍是 effect，不能解决错误的数据流设计。

## 四、useMemo 与 useCallback

业务代码禁止默认使用 `useMemo` 和 `useCallback`。`wisepen/no-memoization` 会把所有命名调用和
`React.useMemo` / `React.useCallback` 属性调用标记为 warning，注释和说明不能豁免。

React 函数组件应先保证没有缓存也能正确工作。`useMemo` / `useCallback` 的身份稳定本身不产生性能收益，只有影响 effect、Context、ref、memo child 或第三方引用契约时才有行为价值。

只有以下情况才允许使用 `useMemo` 或 `useCallback`：

- React Profiler 或可重复基准明确证明计算或子树重渲染构成实际性能瓶颈。
- 第三方命令式 API 明确把引用身份作为注册、取消注册或资源生命周期契约。
- 缓存值是其它已批准 memoization 的必要依赖，且无法通过移动对象创建位置消除。

审查要求：

- 每个 warning 都要判断它保护的是计算、effect 依赖、Context 身份、ref 生命周期还是第三方引用契约。
- 没有明确的引用身份契约或可重复基准时，删除 `useMemo` / `useCallback`，恢复普通计算或普通函数。
- 删除缓存后行为必须保持正确；只是“看起来更快”不构成保留理由。
- `wisepen/no-memoized-fn` 会把所有 `useMemoizedFn` 和 `ahooks.useMemoizedFn` 调用标记为 warning，注释不能豁免。
- 只有在第三方或 imperative API 明确要求函数引用永久稳定，同时回调又必须读取最新闭包时，才保留 `useMemoizedFn`；不得替代普通事件函数。

不要缓存：

- 简单运算，例如 `a + b`。
- 每次渲染都会因为不稳定依赖而变化的函数。
- 只是为了“看起来性能更好”的普通 JSX 片段或 context value。

## 五、JSX

- 列表渲染必须使用稳定且唯一的 key，优先使用数据中的 id。
- 禁止用数组索引作为 key，除非列表完全静态且不会增删、排序。
- 避免在 JSX 中写复杂逻辑，复杂条件、循环、数组操作抽到组件外函数或局部变量。
- 避免 `{count && <Component />}` 这类可能渲染 `0` 的写法，使用 `{count ? <Component /> : null}`。
- 不要在组件内部定义其它组件。
- 避免超过两层的三元表达式嵌套，优先早期 return 或拆变量。
- 避免非必要内联样式对象。

## 六、状态与不可变性

- 永远不要直接修改 state。
- 新状态依赖旧状态时，使用函数式更新，例如 `setCount((count) => count + 1)`。
- 不要存储可以由 props 或其它 state 计算得到的冗余状态。
- 全局或跨组件 UI 状态优先使用项目已有 zustand store。
- 局部简单状态使用 `useState`。

## 七、TypeScript

- 禁止新增 `any`。
- 优先使用类型推断，避免过度复杂的自定义类型。
- 公共 Props 使用 `{ComponentName}Props` 命名。
- Ref 类型使用 `{ComponentName}Ref` 命名。
- 与第三方库交互且类型无法推断时，把不确定类型限制在最小范围，并尽快转换成项目内稳定类型。

## 八、注释

只在必要时写中文注释：

- 关键业务逻辑。
- 复杂计算公式、权限判断、状态转换。
- 非显而易见的兼容逻辑或 hack。
- 必须违反常规规则的地方。
- 对外公共函数或组件的 JSDoc。

不要为每行代码写注释，不要用注释解释显而易见的“做什么”，优先解释“为什么这样做”。

## 九、Refs 与组件边界

### `useRef` 的合理场景

`useRef` 用于保存“不参与渲染、但需要跨渲染保持身份或可变值”的对象，例如：

- DOM 节点：聚焦输入框、测量尺寸、滚动到指定位置。
- 第三方实例：编辑器、PDF Viewer、图表或拖拽实例。
- 生命周期资源：定时器、`requestAnimationFrame`、订阅取消函数。
- 异步竞态标记：记录请求序号、最新任务 ID 或是否仍然有效。

这些场景中，组件内部读取 `ref.current` 来完成明确的实例操作；如果 ref 只是为了让父组件调用普通业务函数，通常说明组件边界设计不合适。

### 父子通信与 imperative interface

- 父组件要告诉子组件“查询条件变了”，通过 props 表达。跨视图的数据失效可沿现有协议通知读取；同一次操作的后续命令由共同父层显式编排，不新增版本号或 store 中转，也不通过 `ref.refresh()` 隐藏业务流程。
- `useImperativeHandle` 只用于真实的实例命令，例如 `focus()`、`scrollToSelection()`、`openFindBar()`。暴露的 interface 应描述稳定、少量、可验证的实例能力，不应泄漏子组件内部请求和状态实现。
- 当一个 interface 只有单个 `refresh()`、`reload()` 或类似方法时，先辨别查询条件、跨视图失效和操作后续步骤，再分别使用声明式输入、已有失效协议或显式事件回调；迁移完成后删除旧 ref、旧类型和中间 wrapper，不保留双路径。
- 第三方组件优先使用其官方 ref/interface 类型。不要通过自定义近似类型或 `RefObject<never>` 强转绕过检查；如果官方类型暴露了异步任务、事件字段或权限结构，应按真实契约调用。
- 每个 ref 都要有实际读取点和明确生命周期。只声明、只透传、从未读取的 ref 是死代码，应在审查或迁移时删除。

### 可读性判断

遇到下面这种链路时应优先重构：

```text
store/version -> 父组件 effect -> 子组件 ref -> 子组件内部请求
```

如果业务含义只是“外部数据变更后重新加载”，应收敛为：

```text
store/version -> 子组件声明式输入 -> 子组件请求
```

这里的 `store/version` 指已有跨视图失效协议；应核对生产者与消费者的生命周期，不能为同一次操作新增版本号中转。

只有需要控制具体 UI 或第三方实例时，才保留 imperative ref。这样可以减少隐藏调用链、重复的 previous-ref 守卫和仅为暴露方法而存在的 interface。

## 十、检查清单

- [ ] Hooks 调用位置合法。
- [ ] 没有可由事件、派生状态、`useApi`、生命周期 Hook 或领域 Hook 替代的 `useEffect`。
- [ ] 新增代码没有 `useEffect`，存量调用已记录为 warning 并进入迁移。
- [ ] 没有 `useUpdateEffect`。
- [ ] 已按事件链契约追踪可疑状态的生产者与消费者，包括请求包装、跨 Hook 和编辑器属性；没有把 lint 零命中当成语义审核结论。
- [ ] `useMemo` / `useCallback` 已进入 warning 审查；保留项能说明具体的计算、effect、Context、ref 或第三方引用契约。
- [ ] `useMemoizedFn` 仅用于同时需要永久稳定引用和最新闭包的契约，存量调用进入 warning 审查。
- [ ] JSX key 稳定唯一。
- [ ] state 更新保持不可变。
- [ ] 未新增 `any`。

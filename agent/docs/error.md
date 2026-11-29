# 前端错误契约

本文阐述如何在前端创建、处理、消费、上报错误。请严格按照本文编写错误相关代码。

## 1. 设计原则

1. **一种错误**：业务面只有 `WisePenError`；可预期失败不用原生 `Error`。
2. 用 `createError` 创建错误。确实需要返回或抛出 `WisePenError` 时，用 `normalizeError` 转换未知值。两者都没有上报副作用。
3. **抛与报互斥**：要么 `throw`，要么 `reportError`。不要 report 完再 throw，也不要中间层报一次、外层再弹 toast。
4. **在消费边界报**：谁发起对用户可见的操作（保存 / 发送 / 上传 / 点击），谁在自己的 catch 终点调用 `reportError`。不要在出错语句旁就近报，也不要丢给 App 根 Boundary；Service / API / 工具只抛不报。
5. **文案与诊断分离**：`reportError` 用 `parseErrorMessage` 生成默认提示。需要操作专属文案时，传入上报选项中的 `message`。

## 2. 契约规范

### `WisePenError`

| 字段        | 说明                                                          |
| ----------- | ------------------------------------------------------------- |
| `code`      | 网络 10–99，客户端 100–999，后端业务码原样带入                |
| `source`    | `'network' \| 'http' \| 'api' \| 'client'`（不再另设 `type`） |
| `message`   | 诊断文案；不是用户文案                                        |
| `serverMsg` | 后端原文（若有）                                              |
| `meta`      | 结构化上下文，可参与 i18n 插值                                |
| `cause`     | 原始异常                                                      |

`parseErrorMessage`：`i18n(code+meta) → serverMsg → 未知`。

### API

```ts
createError(options: WisePenErrorOptions): WisePenError
normalizeError(error: unknown, defaults?: Omit<WisePenErrorOptions, 'cause'>): WisePenError

interface ReportErrorOptions {
  toast?: 'warning' | 'error' | 'info' | 'silence'
  message?: string | ((defaultMessage: string) => string)
  operation?: ExceptionOperation
}
reportError(error: unknown, options?: ReportErrorOptions): string
```

| API                                | 规则                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `createError(options)`             | 按真实来源创建错误并填写 `source`。                                                          |
| `normalizeError(error, defaults?)` | 已是 `WisePenError` 时原样返回。否则用指定或默认的错误码和来源创建错误，原值保存在 `cause`。 |
| `reportError(error, options?)`     | 上报原始值并返回 support ID。默认使用错误 toast。`'silence'` 只上报，`message` 只影响提示。  |

同一请求或同一异常对象的遥测由捕获层去重。每个操作只在一个消费点提示。
已由会话协调器处理的 HTTP 401 由 App 提示并跳转登录，旧会话迟到的 401 也不会再触发业务 toast。

### 分层

| 层                             | 做                               | 不做                                |
| ------------------------------ | -------------------------------- | ----------------------------------- |
| Service / Mapper / 工具 / API  | `createError` + `throw`          | `reportError`、toast                |
| View / Controller / `useApi`   | 消费边界 `reportError` + 更新 UI | 手写 toast、直接 `captureException` |
| 根 Boundary / `window.onerror` | 仅兜底无人 catch 的意外          | 业务主路径                          |

禁止：`createClientError`；业务侧 `new WisePenError` / `captureException` / `toast.*(parseErrorMessage)`；Domain、API、共享工具内 `reportError`。

已收口：`createClientError` / `notifyError` / 错误 toast 旁路、业务侧 `application-handled` 与直接 `new WisePenError`。

## 3. 写法示范

主动创建并上抛（Service / API）：

```ts
const error = createError({
  code: FRONTEND_CLIENT_ERROR.DRIVE_NODE_NOT_FOUND,
  source: 'client',
  meta: { nodeId },
});
throw error;
```

消费边界 catch（View / Controller）：

```ts
try {
  await save();
} catch (err) {
  reportError(err, { operation: 'drawio.save' });
}

// 页面已在对应区域显示错误时，只上报。
reportError(error, { toast: 'silence' });
```

## 4. Lint 检查

只跑错误契约相关规则：

```bash
pnpm lint:error
```

有命中时退出码为 1。规则实现见 [`lint/error.js`](../../lint/error.js)；规则注册、语法诊断归属与专项检查共用 [契约 lint 基础设施](lint.md)，不再维护错误专题的独立扫描脚本。

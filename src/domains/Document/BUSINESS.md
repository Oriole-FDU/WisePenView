# Document 业务知识

> Canonical owner：`src/domains/Document`

## 范围

本文档维护文档上传、后端处理生命周期、详情与权限摘要读取。通用资源位置、权限和互动规则见 [Resource](../Resource/BUSINESS.md)，上传队列的界面布局与交互由对应 UI 流程维护。

## 上传生命周期

- 当前允许 `pdf`、`doc`、`docx`、`ppt`、`pptx`、`xls`、`xlsx`，扩展名按小写解析；单文件上限为 100 MiB，等于上限允许，大于上限拒绝。格式与容量必须在计算 MD5 和初始化请求前校验。依据：[允许格式](service/index.type.ts)、[assertDocumentUploadAllowed](service/DocumentServices.impl.ts)。
- 上传顺序为校验、计算 MD5、初始化上传、必要时 PUT 至 OSS。`pathTagId` 映射为初始化请求的 `mountTargetTagId`，不能在上传后重新推断目标文件夹。依据：[uploadDocument](service/DocumentServices.impl.ts)、[mapUploadDocToApi](mapper/DocumentServices.map.ts)。
- 初始化成功即调用 `onUploadInitialized`，让调用方关联后端 `documentId`。秒传直接返回 `documentId`，不执行 OSS PUT 或上传进度回调；非秒传必须具备有效 `putUrl` 与 `callbackHeader` 才能上传。依据：[uploadDocument](service/DocumentServices.impl.ts)、[UploadDocumentParams](service/index.type.ts)。
- `uploadDocument` 返回只表示前端完成秒传分支或文件传输，不证明解析与资源注册已经完成。上传队列必须继续同步处理状态，只有收到 `READY` 才执行完成回调。依据：[DOCUMENT_PROCESS](enum/index.ts)、[useDriveDocumentUpload](../../components/business/Drive/_common/useDriveDocumentUpload.ts)。

## 状态与允许操作

以下集合以 [Document 枚举](enum/index.ts) 为唯一代码入口，不能在 UI 中按标签文案重新判断：

| 行为   | 状态集合与含义                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 终态   | `READY`、`TRANSFER_TIMEOUT`、`REGISTERING_RES_TIMEOUT`、`FAILED`；终态包含失败，不能都按成功处理。                                                            |
| 可重试 | `REGISTERING_RES_TIMEOUT`、`FAILED`；`TRANSFER_TIMEOUT` 不在当前重试集合中。                                                                                  |
| 可取消 | `UPLOADING`、`UPLOADED`、`REGISTERING_RES`、`TRANSFER_TIMEOUT`、`REGISTERING_RES_TIMEOUT`、`FAILED`；`CONVERTING_AND_PARSING` 与 `READY` 不在当前取消集合中。 |

- 待处理记录的 `documentId` 是后端任务主键，也是列表 key、同步、重试和取消操作的唯一身份。该字段缺失属于 API 契约违约，必须在 Schema 边界失败，不能用名称、数组索引或前端队列 ID 兜底。依据：[PendingDocItemApiSchema](apis/DocumentApi.schema.ts)、[PendingDocItem](service/index.type.ts)、[上传队列模型](../../views/app/drive/_components/UploadQueueTab/_common/uploadQueueModel.ts)。
- 同步、重试与取消必须调用各自的后端能力，不能只更新前端队列就认为后端状态已经变化。依据：[DocumentServices](service/DocumentServices.impl.ts)。

## 详情与权限

- `getDocInfo` 在文档当前版本为 0 时返回 `documentVersionInfo: null`；版本摘要只在版本大于 0 时存在。完整详情消费方需要版本摘要时必须显式拒绝空值，不能虚构默认版本。依据：[DocumentApi Schema](apis/DocumentApi.schema.ts)、[DocumentServices](service/DocumentServices.impl.ts)。
- ResourceAccess 只消费详情响应中的 `resourceInfo` 摘要，不依赖文件版本或预览元数据；不能为了读取权限而强制经过完整详情映射。依据：[getResourceAccessInfo](service/DocumentServices.impl.ts)、[ResourceAccess](../ResourceAccess/BUSINESS.md)。
- 文档复制通过独立 `forkDocument` 请求传送资源 ID、新名称与可选版本，不能把本地文件复制或重新挂载等同于后端 fork。依据：[forkDocument](service/DocumentServices.impl.ts)、[ForkDocumentRequest](service/index.type.ts)、[DocumentApi](apis/DocumentApi.ts)。
- Java 时间统一按毫秒时间戳校验；ONLYOFFICE `Config` 是第三方版本化对象，只校验受控开放对象边界，不在前端复制完整第三方结构。依据：[DocumentApi Schema](apis/DocumentApi.schema.ts)。

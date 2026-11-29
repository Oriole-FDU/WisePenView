# Media 业务知识

> Canonical owner：`src/domains/Media`

## 范围

本文档维护媒体上传、后端处理生命周期、详情、播放与权限摘要读取。当前前端只开放视频上传和播放；图片图床仍归 [Image](../Image/BUSINESS.md)，音频尚未提供资源界面。通用资源位置、权限和互动规则见 [Resource](../Resource/BUSINESS.md)，上传队列的界面布局与交互由对应 UI 流程维护。

## 上传生命周期

- 当前视频允许 `mp4`、`mov`、`webm`、`m4v`，扩展名按小写解析；前端暂不额外设置文件大小上限，最终约束由后端和对象存储负责。格式必须在计算 MD5 和初始化请求前校验。依据：[允许格式](service/index.type.ts)、[readVideoExtension](service/MediaServices.impl.ts)。
- 上传顺序为校验、计算 MD5、初始化上传、必要时 PUT 至 OSS。`pathTagId` 映射为初始化请求的 `mountTargetTagId`，不能在上传后重新推断目标文件夹。依据：[uploadVideo](service/MediaServices.impl.ts)、[mapUploadMediaToApi](mapper/MediaServices.map.ts)。
- 初始化成功即调用 `onUploadInitialized`，让调用方关联后端 `mediaId`。秒传直接返回 `mediaId`，不执行 OSS PUT 或上传进度回调；非秒传必须具备有效 `putUrl` 与 `callbackHeader` 才能上传。依据：[uploadVideo](service/MediaServices.impl.ts)、[UploadVideoParams](service/index.type.ts)。
- `uploadVideo` 返回只表示前端完成秒传分支或文件传输，不证明转码与资源注册已经完成。上传队列必须继续同步处理状态，只有收到 `READY` 才执行完成回调；失败或超时状态保留后端错误信息。依据：[MEDIA_PROCESS](enum/index.ts)、[useDriveVideoUpload](../../components/business/Drive/_common/useDriveVideoUpload.ts)。

## 状态与允许操作

以下集合以 [Media 枚举](enum/index.ts) 为唯一代码入口，不能在 UI 中按标签文案重新判断：

| 行为   | 状态集合与含义                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 终态   | `READY`、`TRANSFER_TIMEOUT`、`REGISTERING_RES_TIMEOUT`、`FAILED`；终态包含失败，不能都按成功处理。                                                |
| 可重试 | `REGISTERING_RES_TIMEOUT`、`FAILED`；`TRANSFER_TIMEOUT` 不在当前重试集合中。                                                                      |
| 可取消 | `UPLOADING`、`UPLOADED`、`TRANSFER_TIMEOUT`、`REGISTERING_RES_TIMEOUT`、`FAILED`；`PROCESSING`、`REGISTERING_RES` 与 `READY` 不在当前取消集合中。 |

- 待处理记录的 `mediaId` 是后端任务主键，也是列表 key、状态同步、重试和取消操作的唯一身份。该字段缺失属于 API 契约违约，必须在 Schema 边界失败，不能用名称、数组索引或前端队列 ID 兜底。依据：[MediaResponseApiSchema](apis/MediaApi.schema.ts)、[PendingMediaItem](service/index.type.ts)、[上传队列模型](../../views/app/drive/_components/UploadQueueTab/_common/uploadQueueModel.ts)。
- 状态同步、重试与取消必须调用各自的后端能力，不能只更新前端队列就认为后端状态已经变化。依据：[MediaServices](service/MediaServices.impl.ts)。

## 详情与权限

- 视频详情由 `getMediaInfo` 提供，播放授权由 `getPlayback` 提供。视频播放使用 `manifestUrl` 指向的 HLS 主清单，`coverUrl` 只作为封面，不能把封面或源文件下载地址当作播放地址。依据：[MediaApi](apis/MediaApi.ts)、[MediaServices](service/MediaServices.impl.ts)。
- `durationMs` 是后端 Java Long，wire 层按字符串校验，只在 service 边界归一化为 number。ResourceAccess 只消费详情响应中的 `resourceInfo` 摘要，不依赖媒体处理状态或播放地址。依据：[MediaApi Schema](apis/MediaApi.schema.ts)、[getResourceAccessInfo](service/MediaServices.impl.ts)、[ResourceAccess](../ResourceAccess/BUSINESS.md)。
- 播放需要 `VIEW`，源文件下载需要 `DOWNLOAD_ORIGINAL`；视频不支持编辑与行内评论，权限配置支持范围由 ResourceAccess 统一过滤。依据：[VideoWorkspace](../../components/editors/VideoEditor/_parts/VideoWorkspace/index.tsx)、[权限动作过滤](../ResourceAccess/enum/index.ts)。
- 媒体服务上的 HLS 主清单与子清单需要携带当前登录 Cookie；清单内的 OSS 初始化片段和媒体分片已经由签名 URL 授权，必须使用匿名 CORS，不能向 OSS 发送 credentialed 请求。当前使用 `hls.js` 按请求来源区分凭据；原生 HLS 不能在同一媒体加载链中切换凭据策略，因此在 manifest 改为短时播放签名之前不作为 fallback。前端必须基于运行时 API 地址解析相对路径，不能写死域名。依据：[VideoPlayer](../../components/editors/VideoEditor/_parts/VideoPlayer/index.tsx)。

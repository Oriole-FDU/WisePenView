# 问卷填写编辑器业务知识

> Canonical owner：`src/components/editors/QuestionnaireEditor`

## 范围

编辑器负责加载当前发布问卷、资源标题和完整资源页编辑器会话；填写、分页导航、唯一提交和已提交结果恢复由共享 [QuestionnaireFilling](../../business/Questionnaire/QuestionnaireFilling/index.tsx) View 负责。问卷契约与答案格式由 Questionnaire domain 拥有；资源标题、权限结果和打开路由由 Resource 拥有。

## 填写流程

- 题目按 Questionnaire domain 生成的页面模型呈现，页标题和题号优先使用后端 `index`；每页只校验本页字段。最终提交前统一校验全部可见题。
- 资源名称作为问卷正文的主标题；页数放在底部操作区，不重复展示通用翻页提示。
- 单页内保留用户输入；翻页不创建服务端草稿。编辑器通过共享填写 View 上报的状态接入 Editor Runtime，离开完整资源页时由资源宿主统一协商退出；笔记内嵌不会注册该运行时。
- 单选与多选都提交 optionId；图片选项的 `content` 作为图片地址，`isImage` 只决定展示方式。布尔题未选择与选择 `false` 是两种不同状态。
- 资源题本期不提供选择器。可选资源题不进入提交值；必填资源题显示不可满足的字段错误并阻止翻页和提交。
- 提交成功后展示完成文案、客观题判分、完整题目与选项、用户答案、参考答案和解析。多选按无序集合判分，任一选项不一致时整题错误。
- 刷新或重新进入已提交资源时，直接恢复结果页，不重新进入空白填写页。
- 本期不展示答卷列表，也不支持提交后编辑。

## Mock

- `mock-questionnaire` 为未填写状态，可验证完整填写和提交。
- `mock-questionnaire-submitted` 预置一份已提交答卷，可验证刷新恢复、判分和答案回顾。

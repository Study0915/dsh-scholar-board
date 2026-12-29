# 学术工作台记录契约与操作规格（S00）

状态：已于 2026-11-10 经用户评审通过，S02–S08 已按本规格实施（见 [PLAN-scholar.md](PLAN-scholar.md)）。决策日期 2026-11-10。本文是 S00 的产出，字段与状态转换供 S02 起写成回归；交互稿浅深色由用户于 2026-11-10 核对（提交 `f17fa2a`）。范围见 [产品规划](scholar-product.md)，术语见 [领域术语](scholar-domain.md)，体验口径见 [体验验收](scholar-experience.md)。持久化方向见 D36，宿主权威与修订号沿用 D5，数据源与授权沿用 D6，能力沿用 D24、D32，打开链接沿用 D26。

本文定义契约，实施完成状态以 PLAN 各任务勾选为准。引用的宿主代码行号是设计时的现状证据，实施时以当时文件为准。

## 已确认的产品决定

2026-11-10 由用户拍板三项，写入本规格后不再隐含：

| 问题 | 决定 |
|---|---|
| 回收站保留与工作区总量 | 回收站 30 天后自动清除；工作区记录上限 10000 条，接近时提醒，到顶阻止新建并提示整理 |
| 用户组件写记录是否要人工授权 | 不需要。记录能力与数据源不声明 permission，与 `widget-board:usage`、`widget-board:data.read` 同类；每次写入记下来源组件便于追查 |
| 材料引用地址类型 | S05 首批仅 http/https，复用 D26 的 `widget.open`；S16 起另收本地路径，只存文本、可复制，不交给 `widget.open`、不作为 shell 参数，也不据此读盘 |

## 记录身份与生命周期

- 每条记录一个稳定不透明 id（UUID，与卡片实例同生成方式），永不复用。删除卡片不触碰记录；记录独立于任何卡片存在。
- 每条记录带自己的 `revision`，每次成功写入加一。更新必须带 `expectedRevision`，宿主在写入队列内再核一次，过期回 `409 { code: 'stale-revision', revision, record }`（沿用 `content/routes.ts:240` 的形状）。创建不带 expectedRevision。
- `createdAt`、`updatedAt` 由宿主记录，UTC ISO 字符串，组件不可写。`schemaVersion` 标记记录形状版本，首批为 1。
- 每条记录有 `kind`（meeting、action、manuscript、literature、research、thesis、project、course、chore、topic、run、member、template、standard）、`archived` 布尔与可选 `deletedAt`。三者组合出生命周期状态：

| 状态 | 判据 | 默认列表 |
|---|---|---|
| 活跃 | `archived=false` 且无 `deletedAt` | 显示 |
| 归档 | `archived=true` 且无 `deletedAt` | 收起，可恢复 |
| 回收站 | 有 `deletedAt` | 只在回收站显示，30 天内可恢复 |
| 已永久删除 | 不在存储中 | 不显示 |

- 归档与回收站都可恢复：恢复清除对应标记，回到先前状态。永久删除仅界面可做，明确范围确认后移除该条，不级联（见关联一节）。

## 字段规格

通用项：所有记录都有 `id`、`kind`、`schemaVersion`、`revision`、`createdAt`、`updatedAt`、`archived`、可选 `deletedAt`、可选 `lastEditedBy`。`lastEditedBy = { widget, instance }` 由宿主在每次写入时填，记来源组件与卡片，组件不可伪造。

容量与空值通则：

- 标题必填，按 Unicode 码点计不超过 200（与 `boardTitleLength` 同一计法）。正文类短文本只受单条字节上限约束。
- 单条记录序列化后不超过 64 KiB（与卡片 state 预算同量级，`limits.ts:9-18`）。
- 可选字段缺席表示「未填」，不用空串冒充有值。可选日期缺席表示「未知」，不伪造倒计时（产品规划行动项一节）。
- 日期与时刻沿用 campus 的两种形状（`packages/model/src/campus` 的 due）：`{ kind: 'date', date: 'YYYY-MM-DD', timeZone }` 表示某一天，按该时区次日零点判逾期；`{ kind: 'instant', at: '<UTC ISO 以 Z 结尾>', timeZone }` 表示一个时刻。夏令时重复时刻要求显式 offset。时区用 IANA 名。

### 组会记录 meeting

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 会议标题 |
| date | `{ kind:'date', date, timeZone }` | 否 | 会议日期，未知留空 |
| topics | string | 否 | 汇报要点，短文本 Markdown |
| feedback | string | 否 | 讨论反馈 |
| openQuestions | string | 否 | 未决问题 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 材料引用 |
| derivedFrom | record id | 否 | 从上次记录准备新提纲时保留来源 |
| participants | string[] | 否 | 参会成员 id（S19），去重，最多 20 位 |

`related` 可指向可关联类型（成员与模板除外）。会议可同时关联多篇稿件。从反馈创建行动项时，行动项的 `source` 指向本会议 id。`participants` 是成员目录 id 的引用，不表示签到、身份或审批；成员停用或改名后仍按 id 显示当时的调用。

### 行动项 action

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 事项标题 |
| status | 枚举 | 是 | todo、doing、blocked、done、cancelled |
| due | date 或 instant | 否 | 可选期限，无期限不倒计时 |
| source | `{ kind:'meeting'\|'manuscript'\|'topic'\|'literature', id }` | 否 | 生成来源 |
| sourceEntry | string ≤64 | 否 | 来源是课题或文献时必填，指向问题、阅读条目的 id |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| blockedNote | string | 否 | 阻碍说明 |
| doneNote | string | 否 | 完成说明 |
| materials | `MaterialRef[]` | 否 | 完成时附的结果材料 |
| owner | string | 否 | 负责人：一位成员 id（S19） |
| collaborators | string[] | 否 | 协作人：成员 id，去重，最多 20 位 |
| confirmers | string[] | 否 | 待确认人：成员 id，去重，最多 20 位 |

状态中文：待办 todo、进行中 doing、受阻 blocked、完成 done、取消 cancelled。取消、完成与删除是三件事：取消改 status，删除进回收站。完成项可查历史。负责人、协作人与待确认人都是个人记录，不表示账号、权限或审批身份（S19）。

来源是课题时，`source` 写 `{ kind: 'topic', id }` 且 `sourceEntry` 写问题条目 id；宿主按这组来源与条目幂等：已经存在未删除的同来源行动项时直接返回它，不重复创建。行动项完成不会自动把问题标为已解决，问题状态仍由用户填写。

### 小论文 manuscript

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 稿件标题 |
| question | string | 否 | 研究问题 |
| stage | 枚举 | 是 | 见下 |
| stageHistory | `{ stage, at, note? }[]` | 是 | 阶段变更历史，宿主维护，可回退 |
| nextStep | string | 否 | 下一步 |
| blockers | string | 否 | 阻碍 |
| target | string | 否 | 目标期刊或会议 |
| due | date 或 instant | 否 | 可选投稿期限 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 正文与代码材料 |
| figures | `ManuscriptFigure[]` | 否 | 图表目录 |
| submissions | `SubmissionRound[]` | 否 | 投稿轮次 |
| revisions | `RevisionItem[]` | 否 | 修回事项，每条指向一轮投稿 |

阶段枚举：构思 idea、实验 experiment、写作 writing、内审 internal-review、已投稿 submitted、修回 revision、已接收 accepted、归档 archived。阶段可退回，拒稿、撤稿、转投记入 `stageHistory` 的 note。首批不显示完成百分比；通信研究可选检查模板（问题与假设、系统模型等）作为可选字段留到 S04/S05，不强制填写。

S05 补齐三个内嵌数组，反馈、改动与证据在同一条稿件里串起来：

- `ManuscriptFigure` 为 `{ id, kind: 'figure'|'table', label ≤32, title ≤200, note?, runs?, plot?, conclusion?, materials? }`。`label` 是「图 1」「表 2」这样的编号，`title` 是图表标题；没有图表时不写这个字段，界面不虚构编号。S14 起 `runs` 引用这条图对应的运行（每条 `{ kind: 'run', id }`，单图 ≤20 条、id 不重复），`plot` 记录绘图代码的 `{ repository?, commit? }`，`conclusion` 是图表结论说明；仓库、提交与结论都只是文字记录，不拉取代码、不执行绘图。
- 图表编号保留原形：排序、筛选与新增不改写已有 `label`，也不自动重编号。
- `SubmissionRound` 为 `{ id, venue, decision, submittedAt?, decidedAt?, deadline?, checklist?, frozenAt?, note? }`。`decision` 只能是待定 pending、小修 minor、大修 major、接收 accepted、拒稿 rejected、撤稿 withdrawn、转投 transferred；日期沿用 `Due` 形状。S17 起一轮还能写投稿期限 `deadline`、用户定义的材料检查表 `checklist` 与冻结时间 `frozenAt`。
- 检查项 `SubmissionCheckItem` 为 `{ id, label ≤200, status, version? }`，`status` 只能是缺 missing、已就绪 ready；`label` 由用户定义（正文、补充材料、声明、图表、代码数据说明等），`version` 是材料版本说明，不超过 80 字符。一轮最多 40 项，id 在一轮内唯一；具体期刊要求由用户维护，不把通用模板当强制规定。
- 冻结只记 `frozenAt` 这个日期，表示当轮提交材料清单与版本说明不再改；界面在冻结后锁住该轮的检查表、期限与版本控件，解冻只是人再点一次，旧轮次的清单不被后续编辑覆盖。提交与接收状态仍由用户维护，不登录投稿系统。
- `RevisionItem` 为 `{ id, roundId, reviewer?, commentNo?, feedback, change?, location?, reply?, status, reason?, actionId?, materials? }`。`roundId` 必须指向本稿件 `submissions` 里的一轮；`status` 只能是待改 todo、处理中 doing、已完成 done、不改 declined。`feedback` 必填且不超过 2000 字符，`change`、`reply` 与证据可留空；`reviewer`（审稿人称呼，≤80）、`commentNo`（意见编号，≤40）与 `location`（修改位置，≤200）都是文字记录。`status` 为 declined 时 `reason` 必填；`actionId` 指向由这条意见转出的行动项，重复点击回到同一条，行动项完成不自动表示回复已完成。
- 意见转行动项时 `source` 写 `{ kind: 'manuscript', id }`、`sourceEntry` 写修回条目 id，与课题问题转行动项同一套幂等规则。
- 删除一轮投稿时，界面连带移除指向该轮的修回事项；宿主在读盘时也拒绝指向不存在轮次的记录。修回已完成但没写改动或没附证据时，界面写「未记改动」「未附证据」，不用具名结论顶替。
- 按选定轮次导出 Markdown：轮次刊会、决定、投稿与决定日期、期限、冻结日期与说明，检查表逐项写 `[x]`/`[ ]`、版本与缺失数，再列该轮每条意见的审稿人、编号、反馈、位置、改动、回复、不采纳理由、关联行动项与证据标题；导出只是文本，不改记录。
- 搜索匹配图表编号、标题、备注、结论说明、绘图代码仓库与提交，以及图表材料标题，轮次的刊会与备注、检查项标签与版本，修回的反馈、改动、审稿人、编号、位置、回复、理由与材料标题。

### 标准与技术资料 standard

每条记录对应一个规范版本。组织、规范编号、Release 和版本号保存后锁定。登记新版时通过 `previousId` 连接同一组织和编号的前版，前后两条的 Release 或版本号必须不同。核查日 `checkedAt` 由用户填写，清空后恢复待核查。版本链不能成环，来源缺失时保留引用。

条款 `sections` 记录定位、理解、设计和问题。其项目、研究与运行引用参加反向查询，导入时按记录 ID 重映射。需求和交付物的条目 ID 在项目内保持原值。变更请求 `changes` 单独记录，不推断已被采纳。字段、上限和校验规则见 [标准实施约定](scholar-project-workflow.md#s20-实施约定)。

### 文献 literature

S05 补齐。文献记录的是「我读到了什么、读懂了什么」，不是订阅条目本身：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 文献标题 |
| authors | string | 否 | 作者，一行原样记录 |
| venue | string | 否 | 期刊或会议 |
| year | integer 1000–3000 | 否 | 出版年份，未知留空 |
| url | string | 否 | 来源地址，只收 http/https，经 `isOpenableUrl` 校验（D26） |
| stage | 枚举 | 是 | 待读 queued、在读 reading、已理解 understood |
| doi | string | 否 | 正式 DOI，按 `10.xxxx/…` 规范化保存（S15） |
| arxivId | string | 否 | arXiv 主 id，去掉版本号（S15） |
| arxivVersion | string | 否 | arXiv 版本，例如 `v2`（S15） |
| format | 枚举 | 否 | 预印本 preprint、正式发表 published、其他 other（S15） |
| versions | `Ref[]` ≤20 | 否 | 同一工作的其他版本，只指向文献记录，id 不重复（S15） |
| reading | `ReadingEntry[]` ≤100 | 否 | 实际读到的位置与笔记（S15） |
| external | `ExternalSourceRef[]` ≤4 | 否 | 从 Zotero 导入时的提供方、库、条目 key、接口版本与读取时间（S16）；外部版本与记录自己的修订号无关 |
| understanding | string | 否 | 自己的理解，不是订阅摘要 |
| questions | string | 否 | 仍未想清的问题 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 笔记、幻灯片或复现代码的链接 |

阅读条目 `ReadingEntry`：`id`（稳定 id，≤64）、`location`（章节、页码或公式位置）、`note`、`understanding`、`questions`、`reproduce`（待复现事项）、`at`（日期）与可选 `actionId`（由它转出的行动项）。各段文字不超过 2000 字符；条目 id 在一条记录里不重复。

- 阅读阶段由用户维护；订阅获取、加入工作台与完成阅读是不同事实（领域术语）。从文献追踪卡加入工作台时带入标题、作者、刊会、年份、来源地址、DOI、arXiv 主 id 与版本，阶段从待读开始，摘要不写入 `understanding`。只读了几节不会自动算全文已读。
- 标识在写入时规范化；读盘时只报告形状问题，不改写旧数据。旧记录没有这些字段时按「未填」处理。
- `related` 可指向可关联类型（成员与模板除外）。理解、问题与阅读条目都参与搜索。
- 阅读条目里的问题可转行动项：`source` 写成 `{ kind:'literature', id }`，`sourceEntry` 是阅读条目的 id；同一条目重复转时回到已有的行动项。文献来源的行动项在读盘时与课题来源同样校验。
- 工作台查重先比规范化 DOI，再比 arXiv 主 id，再比来源地址（忽略版本号）；标题相近只作候选。回收站里的记录不参与查重，归档记录参与。重复预览逐项列出双方字段，由用户选择保留现有、补充缺失字段、建立版本关系或仍要加入；不从同标题直接删除记录。
- 订阅在卡片 props 里保存名称、查询条件、来源与分类；查询条件留空时按分类组成 `cat:<分类>`，旧卡片只存分类时仍读得到原来的订阅。
- 外部来源 `ExternalSourceRef` 为 `{ provider: 'zotero', library, itemKey, apiVersion, fetchedAt }`（S16）。导入只填表里仍是空的字段，理解、问题、阅读条目与材料不动；外部版本与记录自己的修订号分开保存，读回来不拿来覆盖本地 `revision`。

### 研究记录 research

S05 补齐。研究记录是「我做过什么、看到了什么」，不是实验程序本身；卡片只记录，不执行任何代码或仿真：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 这次推导、仿真或实验的标题 |
| method | 枚举 | 是 | 推导 derivation、仿真 simulation、实验 experiment |
| question | string | 否 | 这次想回答的研究问题 |
| purpose | string | 否 | 方案目的（S12） |
| hypothesis | string | 否 | 方案假设（S12） |
| steps | string | 否 | 计划步骤；只记录，不执行（S12） |
| environment | string | 否 | 机器、工具链版本与依赖，原样记录 |
| seed | string | 否 | 一组或多组随机种子，原样记录 |
| parameters | `ResearchEntry[]` | 否 | 参数，每条带名称、数值与可选单位 |
| metrics | `ResearchEntry[]` | 否 | 指标，每条带名称、数值与可选单位 |
| conclusion | string | 否 | 看到的结论 |
| conclusionBasis | string | 否 | 结论依据（S14） |
| conclusionScope | string | 否 | 适用边界：条件、数据集合与不适用的情况（S14） |
| conclusionEvidence | `EvidenceRef[]` | 否 | 结论引用的记录与冻结修订号（S14） |
| template | `TemplateSnapshot` | 否 | 应用过的模板与当时取值（S13） |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 结果表、图、日志或复现代码的链接 |

`ResearchEntry` 形状为 `{ name: string, value: string, unit?: string, definition?: string }`：名称与数值都非空、按 Unicode 码点不超过 200，单位不超过 32 字符，定义按文字原样保存，单组最多 64 条。数值与种子都按文字保存（如 `0–20`、`3.2e-4`、`11, 42, 97`），宿主不解析数值也不换算单位。

`EvidenceRef` 形状为 `{ kind, id, revision, entryId?, materialId?, summary? }`（S14）：`kind` 为可关联的记录类型，`id` 指向记录，`revision` 是引用那一刻记录自己的修订号；`entryId` 与 `materialId` 可选到记录内的条目与材料，`summary` 是冻结的依据摘要（≤2000 字符），单条结论最多引用 50 项且 id 不重复。详情读取当前记录后与冻结的 `revision` 比较，不同就显示「来源已更新」，但不改写冻结的修订号；来源缺失、归档与回收站分别标记。引用只保存摘要，不保存外部文件或全部历史记录。

- 环境、种子、参数与指标缺失时界面显示「未知」，不猜默认值；`method` 缺省不是合法记录，创建时必须写明。
- `related` 可指向可关联类型（成员与模板除外）。标题、问题、目的、假设、步骤、环境、种子、结论、结论依据、适用边界、证据摘要、参数指标与模板取值的文本都参与搜索。
- 研究记录同时是运行记录可以选择的方案；详情列出以它为 `plan` 的运行，「新建运行」建出一条 `planned` 运行，在运行记录卡继续填写（S12）。
- 记录不触发实验、不下载材料、不遍历磁盘；结论与材料只是文字与链接（产品规划研究记录一节）。
- 列表按做法筛选，可选全部、推导、仿真与实验；筛选只在活跃视图生效，归档与回收站各按自己的视图显示。

### 研究课题 topic

S11 补齐。课题记录的是「我正在追什么问题、现在判断到哪、下一步做什么」，不是研究结果本身：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 课题标题 |
| question | string | 否 | 一句话研究问题 |
| goal | string | 否 | 目标 |
| hypothesis | string | 否 | 假设 |
| judgment | string | 否 | 当前判断 |
| nextStep | string | 否 | 下一步 |
| questions | `TopicQuestion[]` | 否 | 问题条目，最多 100 条 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 课题材料链接 |

`TopicQuestion` 形状为 `{ id: string ≤64, text: string ≤2000, status, actionId?: string }`。`id` 在一条课题里唯一且稳定；`status` 只认待解 open、调查中 investigating 与已解决 resolved；`actionId` 指向由该条目创建的行动项，可缺省。问题是否解决与行动项是否完成分开记录。

- 转成行动项时先保存课题，再以 `source = { kind: 'topic', id }`、`sourceEntry = 问题条目 id` 建行动项，最后把行动项 id 写回条目；同一问题重复点击不会多出行动项。
- 移除问题条目只从 `questions` 中删掉该条，不级联删除已创建的行动项；行动项仍保留来源 id，界面显示来源条目已移除。行动项被移入回收站或永久删除时，问题条目保留原 `actionId` 并显示行动项缺失，可重新创建。
- 列表行显示待解问题数、标题与问题 / 当前判断；搜索匹配标题、问题、目标、假设、当前判断、下一步与问题条目文字。
- 课题卡与统一关联选择器都声明 `widget-board:records.open`，可打开关联记录；问题条目上的行动项也可直接打开。

### 运行记录 run

S12 补齐。运行记录「按某个方案实际做了什么、配置是什么、看到了什么」，不执行脚本，也不连接实验平台：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 这次运行的标题 |
| plan | `RecordRef` | 否 | 指向 `research` 方案；来源缺失可在详情重选 |
| status | 枚举 | 是 | 计划中 planned、运行中 running、成功 succeeded、失败 failed、已取消 cancelled |
| code | `RunCode` | 否 | `{ repository?, commit? }`，原样记录 |
| datasets | `RunDataset[]` | 否 | 数据集及划分、版本，最多 32 条，`id` 在一条运行里唯一 |
| checkpoints | `ResearchEntry[]` | 否 | 模型检查点；未给值时保持未知 |
| config | `ResearchEntry[]` | 否 | 实际配置；名称、值与可选单位、定义 |
| environment | string | 否 | 机器、工具链与依赖 |
| seed | string | 否 | 随机种子，原样记录 |
| evaluation | string | 否 | 评估集合或口径 |
| startedAt | string | 否 | 开始时刻，ISO 8601，保存为 UTC；未知留空 |
| endedAt | string | 否 | 结束时刻，规则同上；成功不要求补造时间 |
| metrics | `ResearchEntry[]` | 否 | 观测指标 |
| artifacts | `MaterialRef[]` | 否 | 日志、检查点文件与结果产物的链接 |
| failure | string | 否 | 失败原因，失败与负结果照常保存 |
| note | string | 否 | 备注 |
| results | `RunResult[]` | 否 | 观测结果，最多 50 条 |
| template | `TemplateSnapshot` | 否 | 应用过的模板与当时取值（S13） |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 报告、图表与复现材料的链接 |

`RunCode` 的仓库与提交都可留空，不猜 URL 或 SHA。`RunDataset` 形状为 `{ id ≤64, name ≤200, split?, version? }`，划分与版本按文字原样保存。

`RunResult` 形状为 `{ id ≤64, kind: 'single'|'aggregate', text ≤2000, sources?: string[] ≤20, method? ≤200, sampleSize?: number, dispersion? ≤200, manual?: boolean }`。`id` 在一条运行里唯一，`sources` 是来源运行的 id 且不重复，`sampleSize` 是非负整数。单次结果不显示来源、方法与手工标记。

- 结果必须分清单次运行与统计汇总：汇总应写来源运行、统计方法与样本数、离散度是否可用；没有原运行可引用时把 `manual` 设为 `true` 并写明方法，不得同时填 `sources` 与 `manual`，也不编造种子。汇总既没有来源又没有手工标记是非法记录。
- 时间是单一时刻：界面按本地时间填写，保存统一转成 UTC；只收 ISO 8601，缺失保持未知，界面不按开始时间推断状态。
- 状态由用户维护，本项不接数据源、不自动推进成功或失败；`status` 创建时必填。
- 方案参数属于研究记录，运行的 `config` 与实际 `metrics` 只记录这次运行的值；指标名称、值、单位与定义保持一组，未给值与数值零分别保存。
- 「复制为计划」复制方案、配置、环境、种子与数据集描述，新运行从 `planned` 开始；不复制状态、结果、起止时间与产物。
- 引用：`plan` 指向 `research`，结果 `sources` 指向 `run`；导出导入会重映射这些 id，来源缺失时保留原 id 并显示「来源缺失」，可重选。
- 搜索匹配标题、环境、种子、评估口径、失败原因、备注、配置与指标的文本、模板取值的文本、数据集名称与版本、代码仓库与提交、产物标题及结果文字。
- 列表按状态筛选，可选全部与五种状态，只在活跃视图生效；摘要行显示状态、起止时间与数据集或结果摘要。

### 实验模板 template

S13 补齐。模板记录「做这类实验要填哪些字段」，不是可执行程序，也不包含机构或学校的格式要求：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 模板名称 |
| direction | 枚举 | 是 | 适用方向：signal 信号处理、optical 光通信、asr 语音识别、general 通用 |
| fields | `TemplateField[]` | 是 | 字段定义，至少 1 条、最多 48 条，`key` 在一条模板内唯一 |

`TemplateField` 形状为 `{ key ≤64, label ≤80, type, group?, unit ≤32, note? ≤200, when? ≤200, options? }`。`type` 只认 text 文本、number 数值、select 单选；`group` 只认 input 输入、metric 指标、config 配置；`select` 必须带 1–20 个选项，每个选项 ≤60 字符，其他类型不带选项。`note` 是字段说明，`when` 是填写时机提示，都按文字原样保存。

`TemplateSnapshot` 形状为 `{ id ≤64, version ≥1 整数, values: { key, label, value ≤2000 }[] ≤48 }`，`key` 在快照内唯一。研究记录与运行记录应用模板时写入快照：id 指向来源模板（内置模板或 `template` 记录），version 记下当时版本，personal 模板的 version 就是该记录的 revision；values 是应用时勾选并确认的取值。

- 内置模板随契约版本发布：`signal-processing`、`optical-detection`、`semantic-asr`，各自带版本、方向与字段定义。内置模板只读，不落盘、不占配额，升级随插件版本发生。
- 个人模板就是 `template` 记录，复用记录的存储、配额、草稿、归档回收站、导出导入与备份；新建、编辑、删除与其它记录一致，删除只进回收站，不级联改动已应用快照的研究或运行记录。
- 模板改动不影响旧记录：快照保存 id、版本与取值，模板后续改名、改字段、升版本或删除，旧研究记录和运行记录仍按快照显示原来的字段与取值。
- 字段按角色分流：`group=input` 写入研究 `parameters` 或运行 `config`，`group=metric` 写入 `metrics`；键或标签为 seed、随机种子、种子，evaluation、评估集合、评测集，environment、env、环境时分别写入专门的 `seed`、`evaluation`、`environment` 字段。同名条目替换，不重复追加；取值为空则跳过，不生成半填条目。
- 模板不参与 `related`：`template` 不在 `RELATION_KINDS` 里，既不能被别的记录关联，模板自身也不保存 `related`。
- 模板只定义字段与取值，不执行任何代码、不调用外部服务、不生成脚本；应用模板只改当前编辑中的表单，保存前可继续手工修改。
- 搜索匹配模板标题、方向以及字段的标签、说明、时机与选项；列表按方向筛选，摘要行显示方向与字段数。
- 导出导入与记录备份包含 `template` 记录；内置模板不进入导出包，导入后仍由插件提供。快照里的模板 id 随记录一起导出，指向包外模板时与其它引用一样保留原 id 并可显示来源缺失。

### 毕业论文 thesis

S06 补齐。毕业论文记录的是「写到哪、还差什么、材料在哪」，不是学校模板，也不判断毕业资格：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 论文标题 |
| question | string | 否 | 论文要回答的总问题 |
| chapters | `ThesisChapter[]` | 否 | 章节与各自进度 |
| results | `ThesisResult[]` | 否 | 已有的成果来源 |
| experiments | `ThesisExperiment[]` | 否 | 待补实验 |
| milestones | `ThesisMilestone[]` | 否 | 学位节点，由用户自行维护 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 论文提纲、图表与全文的链接 |

- `ThesisChapter` 为 `{ id, title ≤200, status, question?, note?, links? }`。`status` 只能是计划 planned、撰写 drafting、修订 revising、完成 done；章节顺序就是数组顺序，宿主不重排也不补编号。S17 起章节可用 `links` 关联课题、稿件与研究记录（每条 `{ kind, id }`，最多 20 条、同一记录只留一次），界面的下拉只列这三类可选项，来源不在时照常显示原 id。
- `ThesisResult` 为 `{ id, kind: 'manuscript'|'research', recordId, note? }`。成果只存来源记录的 id，指向稿件或研究记录；来源还没建好时也允许保存，读的时候界面显示「来源缺失」，不级联删除也不改写成一段文字摘要。
- `ThesisExperiment` 为 `{ id, title ≤200, status, plan?, actionId?, note? }`，`status` 只能是待补 todo、进行中 doing、完成 done。`plan` 是实验方案（不超过 2000 字符），`actionId` 指向关联行动项；完成行动项不自动把实验标成完成，实验状态仍由用户维护。
- `ThesisMilestone` 为 `{ id, label ≤60, status, due?, note? }`，`status` 与待补实验相同。`label` 是用户给节点起的名字（如「预答辩」），`due` 沿用 `Due` 形状。学位要求由用户维护，不预设学校规则，也不根据节点完成情况判断毕业资格。
- 搜索匹配章节标题、问题与说明，成果来源的说明，待补实验的标题、方案与说明，学位节点的标题、说明，以及论文问题与关联行动项。列表行显示章节进度、未完成实验数与最近的学位节点；没有节点时写「未定节点」。
- 材料只是链接，不复制文件、不下载；一个节点或实验是否算完成由用户勾选，界面不按日期推断。

### 横向项目 project

S07 补齐。横向项目记录的是「我负责什么、交付到哪、和谁沟通过、还差什么」，不是合同台账：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 项目名称 |
| summary | string | 否 | 需求摘要，一段短文本 |
| requirements | `ProjectRequirement[]` | 否 | 需求与验收口径（S18） |
| requirementChanges | `ProjectRequirementChange[]` | 否 | 需求版本变更（S18） |
| tasks | `ProjectTask[]` | 否 | 个人负责的事项 |
| deliverables | `ProjectDeliverable[]` | 否 | 交付物及其版本 |
| communications | `ProjectCommunication[]` | 否 | 沟通结论，来源会议走 `related` |
| milestones | `ProjectMilestone[]` | 否 | 验收节点，由用户自行维护 |
| issues | `ProjectIssue[]` | 否 | 待确认问题 |
| reviews | `ProjectReview[]` | 否 | 评审记录（S19），最多 100 条 |
| handovers | `ProjectHandover[]` | 否 | 交接清单（S19），最多 50 条 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 需求摘要、方案与交付材料的链接 |

- `ProjectTask` 为 `{ id, title ≤200, status, due?, note?, materials?, requirement?, actionId?, owner?, collaborators?, confirmers? }`。`status` 只能是待办 todo、进行中 doing、受阻 blocked、完成 done。`requirement` 指向本项目的一条需求 id，需求删除后保留原值并在详情标为缺失；`actionId` 指向由该事项转出的共享行动项，重复点击回到同一条。`owner` 是一位成员 id，`collaborators` 与 `confirmers` 是成员 id 列表（各去重，最多 20 位）；停用或改名后按 id 显示成员目录里的最新称呼，不级联清空。
- `ProjectDeliverable` 为 `{ id, name ≤200, version ≤32, status, due?, note?, materials?, requirements?, testReports?, limitations?, deliveredAt?, acceptances?, frozen? }`。`status` 只能是草稿 draft、评审中 review、已交付 delivered、已验收 accepted；版本按文字原样保存（如 `v0.3`、`草案 1`），宿主不解析也不排序。`requirements` 是建立交付物时绑定的需求 id 与版本，需求后来升级也不改写这份依据；`testReports` 是测试报告材料，与实现材料分开列；`limitations` 是已知限制（≤1000）；`deliveredAt` 是实际交付日期，与计划 `due` 分开；`acceptances` 是验收记录（每项含 id、可选日期、必填意见、通过与否、可选待补事项），失败也留档；`frozen` 是材料清单快照（必填冻结日期与材料引用），只存引用与当时字段，不复制外部正文。
- `ProjectRequirement` 为 `{ id, no?, title ≤200, description?, version ≤32, status, sources?, materials?, metric?, unit?, threshold?, testMethod?, tasks?, actionId? }`。`status` 只能是待确认 pending、已确认 confirmed、已取消 cancelled；`description ≤2000`、`metric ≤200`、`unit ≤32`、`threshold ≤400`、`testMethod ≤1000`。`sources` 指向来源记录，`tasks` 指向服务这条需求的事项 id（去重，删除后保留并在追溯区标缺失）；`actionId` 指向由需求转出的共享行动项。每条记录的 `requirements` 最多 100 项。
- `ProjectRequirementChange` 为 `{ id, requirementId, fromVersion ≤32, toVersion ≤32, at?, reason, impact?, communication?, confirmation? }`。`reason` 必填（≤2000），`impact` 与 `communication` 各 ≤2000，`confirmation ≤200`；变更只追加，不改写旧版本。每条记录最多 200 条变更。
- `ProjectCommunication` 为 `{ id, summary ≤200, at?, note? }`。`summary` 是一句话结论；沟通来源的会议通过 `related` 指向会议记录，不复制会议正文。
- `ProjectMilestone` 为 `{ id, label ≤60, status, due?, note? }`，`status` 只能是待办 todo、进行中 doing、完成 done。节点名称、日期与状态都由用户维护，不预设合同规则，也不判断合同履约。
- `ProjectIssue` 为 `{ id, title ≤200, status, note?, actionId? }`，`status` 只能是待确认 open、沟通中 doing、已解决 resolved；`actionId` 指向由该问题转出的共享行动项。
- `ProjectReview` 为 `{ id, target, targetId?, targetVersion?, reviewer?, at?, opinion, decision, followUp? }`。`target` 只能是项目 project、交付物 deliverable 或需求 requirement；评审交付物或需求时 `targetId` 必填并指向本项目条目 id，评审项目本身时留空。`targetVersion ≤32` 只记录对象当时的版本，不随对象升级改写；`reviewer` 是一位成员 id；`opinion ≤2000` 必填，`decision ≤200` 必填，`followUp ≤2000`。
- `ProjectHandover` 为 `{ id, receiver?, at?, progress?, materials?, instructions?, issues?, todos?, confirmed, confirmedAt? }`。`receiver` 是一位成员 id；进度、材料、操作说明、已知问题与待办各 ≤2000；`confirmed` 必须由用户手动记录，未确认时不能写 `confirmedAt`，生成交接草稿不算确认。每条记录最多 100 条评审、50 条交接。
- 评审人与接手人只按成员 id 记录个人分工，不构成审批、签收或合同验收；交接确认只说明用户自己记录过这次交接。
- 默认模板不收合同金额、报价、付款节点与其他敏感业务详情；多人审批与经费管理另行决定。事项、交付物、节点与问题是否完成都由用户维护，界面不按日期推断。
- 搜索匹配需求摘要、需求编号与验收口径、需求变更原因与影响、事项标题与说明、交付物名称、版本与已知限制、验收意见与待补事项、沟通结论与说明、节点名称、问题标题与说明、评审意见、决定与后续行动、交接进度、说明、已知问题与待办，以及材料和关联记录（S18、S19）。
- 列表行显示事项进度、未解决问题数与最近的验收节点，以及第一件交付物及其版本；没有节点时写「没有未完成的验收节点」。

### 课程 course

S08 补齐。课程记录的是「这一门课在哪个学期、上到哪、还有哪些作业考试」，不是培养方案，也不算学分：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 课程名称 |
| term | `CourseTerm` | 是 | 学期与起止日期 |
| code | string | 否 | 课程号 |
| teacher | string | 否 | 任课教师 |
| schedule | string | 否 | 上课时间 |
| notes | string | 否 | 学习笔记 |
| work | `CourseWork[]` | 否 | 作业与考试 |
| related | `Ref[]` | 否 | 可关联类型互指，成员与模板除外 |
| materials | `MaterialRef[]` | 否 | 课件、作业要求与资料链接 |

- `CourseTerm` 为 `{ label ≤40, start?, end? }`。`label` 是用户给学期起的名字（如「2026 秋」），起止只收日期形状，不收时刻；起止可以留空。学期由用户维护，宿主不按日期自动归档课程。
- `CourseWork` 为 `{ id, kind, title ≤200, status, due?, late?, note?, materials? }`。`kind` 只能是作业 assignment 或考试 exam；`status` 只能是待办 todo、进行中 doing、完成 done。`late` 只在用户显式勾选时为 `true`，宿主不按日期推断补交。
- 课程不计学分、不校验先修或培养规则，也不判断是否满足毕业要求。
- 列表按学期分组：有起止日期的学期按开始日期从新到旧排在前面，只有名称的排在后面并按名称排；组内按最近一个未完成作业考试的日期从早到晚。活跃视图顶部另有「近期事项」，把各门课的未完成、有日期的作业与考试按日期排在一起，点击进入对应课程。
- 搜索匹配课程名、课程号、教师、上课时间、学习笔记、作业考试标题与说明、材料标题以及关联记录；学期名不进入搜索，避免与跨学期同名课程混淆。
- 已有校园事务卡（campus）继续按自己的每卡 state 工作；两者不自动迁移，要不要把旧事项搬进课程或事务卡由用户选择。

### 其他事务 chore

S08 补齐。其他事务收纳不属于课程与论文的杂事，按期限查看：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤200 | 是 | 事务名称 |
| category | string ≤40 | 是 | 自定义类别，如「行政」「生活」 |
| status | string | 是 | 待办 todo、进行中 doing、完成 done、已取消 cancelled |
| due | `Due` | 否 | 期限，未知留空 |
| note | string | 否 | 说明 |
| related | `Ref[]` | 否 | 关联记录，可关联类型（成员与模板除外） |
| materials | `MaterialRef[]` | 否 | 票据、通知与办理材料的链接 |

- `category` 由用户输入，已有类别在表单里作为候选；宿主不预置固定类别表，也不据此推断业务。
- 期限只用于排序与筛选：逾期、七天内、无期限三个快捷筛选，今天同时算进逾期与七天内；列表按期限从早到晚，没期限的排在后面，同一天按最近更新从新到旧。期限不参与判断事务是否办完。
- 完成 done 与取消 cancelled 是两种状态；完成后可以归档，归档不收进回收站，恢复后回到活跃列表。
- 搜索匹配事务名、类别、说明与材料标题。
- 校园事务卡继续可用；迁移由用户选择，不自动导入。

### 成员目录 member

S19 补齐。成员目录只记「我按什么称呼找人、他在这件事里做什么」，不是账号体系，也不产生权限：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| title | string ≤80 | 是 | 显示称呼，由用户自己起；同名允许 |
| role | string ≤200 | 否 | 角色说明，如「负责仿真与数据」；不是权限 |
| enabled | boolean | 是 | 启用状态；停用后仍可查询，历史分工不级联删除 |
| note | string ≤2000 | 否 | 备注 |

- 成员 id 与其他记录一样稳定不透明，改名不改变 id；引用方按 id 显示最新称呼，历史冻结版本保留当时摘要。
- 不要求也不保存真实姓名、电话、邮箱或任何认证材料；界面上的成员字段不能用来断言「已由某人审批」。
- `lastEditedBy` 仍记组件来源与卡片，不冒充成员本人编辑。
- 成员不参与 `related` 关联（与模板一样），分工只通过 action、meeting、project 的成员字段引用。
- 停用成员不是删除：已有分工、评审与交接引用保留，列表仍可查到该成员。

### 材料引用 MaterialRef

材料引用是内嵌在记录里的对象，首批不作为独立存储记录：

| 字段 | 形状 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 记录内局部键，用于列表渲染 |
| kind | 枚举 | 否 | 网页 web、本地路径 local（S16）；未填时按有没有 `url` 判定，旧记录仍是网页 |
| url | string | 网页必填 | http/https，经 `isOpenableUrl` 校验（D26） |
| path | string ≤1024 | 本地必填 | 一行路径文本（S16），只保存与复制，不解析、不展开、不检查磁盘 |
| title | string ≤200 | 是 | 链接说明 |
| note | string | 否 | 备注 |
| purpose | string ≤200 | 否 | 这份材料用来做什么（S16） |
| device | string ≤80 | 否 | 材料所在设备的标签，由用户自己填；换设备打开时据此提示（S16） |
| version | string ≤80 | 否 | 材料自己的版本说明，不是记录的修订号（S16） |
| checkedAt | date | 否 | 最后一次核对材料仍可用的日期（S16） |

保存引用不表示已复制、备份或读懂材料（领域术语）。材料随所属记录导出为文本，不复制文件正文；导入预览统计写成本地路径的条数，提示路径等私人信息随包带走。网页地址交给 `widget.open`；本地路径只在界面上复制文本，不打开、不执行，也不作为 shell 参数。宿主能力 `materials.device` 只报当前平台（`win32`、`darwin`、`linux` 或其他），不报主机名与用户名；设备标签由用户在卡片设置里起名，跨设备时界面提示这条路径不在本机。

### 数组与总量上限

| 项 | 上限 |
|---|---|
| 单条 related | 100 |
| 单条 materials | 64 |
| 单条 parameters 或 metrics | 64 |
| 单条 figures | 100 |
| 单条 figure.runs（图表引用运行，id 在图表内唯一） | 20 |
| 单条 conclusionEvidence（结论证据，id 不重复） | 50 |
| 单条 submissions | 50 |
| 单条 submission.checklist（检查项，id 在一轮内唯一） | 40 |
| 单条 revisions | 200 |
| 单条 chapters 的 links（同一记录只留一次） | 20 |
| 单条 stageHistory | 200 |
| 单条 chapters / results / experiments | 各 100 |
| 单条 tasks / deliverables / communications / issues | 各 100 |
| 单条 work（课程作业与考试） | 100 |
| 单条 milestones | 50 |
| 单条 questions（课题问题条目，每条文字 ≤2000） | 100 |
| 单条 datasets（运行数据集，每条 id 在运行内唯一） | 32 |
| 单条 results（运行结果，每条文字 ≤2000，来源运行 ≤20） | 50 |
| 单条 fields（模板字段定义，key 在模板内唯一，选项 ≤20 个） | 48 |
| 单条 template.values（应用快照取值，key 在快照内唯一，单值 ≤2000 字符） | 48 |
| 单条序列化字节 | 64 KiB |
| 工作区记录条数 | 10000 |
| 工作区记录总字节 | 16 MiB |

条数与总字节任一先到即视为到顶：到 90% 提醒，到顶阻止新建并提示整理，不静默丢弃。回收站里的记录计入条数与字节，避免靠删除绕过上限。

## 关联与引用

- 关联只存指向方的前向 id，反向引用由宿主现算，不双写。例如行动项的 `source` 存会议 id，会议详情里的「生成的行动项」由扫描 `source==本会议` 得出。单一存储文件让这份推导总是一致。S14 起研究结论的 `conclusionEvidence` 与稿件图表的 `runs` 也计入前向引用，来源详情能看到反向引用。
- 引用失效须可见：被指向的记录不在存储中（含已永久删除）时，引用方保留该 id，界面显示「来源缺失」。删除来源记录不级联删除事项或材料（产品规划行动项一节）。
- 回收站里的来源记录：引用方仍可显示其标题并标注「已在回收站」，恢复后照常。
- 移除卡片不删除记录；重新添加同类卡片仍按 id 找到原记录。组件不得读写其他实例的私有 state，记录是独立的共享存储（D36）。

## 存储与写入

- 新增宿主级存储 `$DSH_HOME/widget-board/records.json`，形状 `{ version: 1, records: Record[] }`。首批整份一份文件：记录高度互链，单文件让关联、反向引用与跨视图一致只需一次原子写入，不留跨文件崩溃窗口。campus 的每卡 state 不动，静态种子与待办继续可用。
- 写入走与看板相同的串行队列＋临时文件改名（`workspace.ts:146-151,196-210`），失败不阻断后续。更新在队列内核 expectedRevision，成功 revision+1、updatedAt 刷新、lastEditedBy 填写。
- 版本迁移沿用 readBoard 模式（`state.ts:312-332`）：读盘认旧 schemaVersion，在内存补齐，下一次保存才写新形状；不合法保留原文件并报错。首批无旧记录可迁，schemaVersion=1。
- 不从自由文本自动推断业务记录；迁移提供预览、用户选择与失败恢复（产品规划记录与材料一节）。
- 重审条件：当记录条数或单份体积使整份写入成为瓶颈时，按 D21 拆成每条一份并维护关联索引，届时重新核定反向引用与跨文件一致性。这条与 D5→D21 的演化同路。

## 草稿与保存反馈

- 记录编辑草稿复用 drafts 存储（`drafts/store.ts`），target 联合新增 `{ kind: 'record', recordId? }`，表单存 `form`。新建草稿无 recordId。沿用 ≤20 份、16 MiB、临时文件改名、目录级串行。
- 保存状态可见：保存中、已保存、失败、冲突分别呈现（体验验收编辑一节）。失败保留草稿，不伪装成功。冲突回 409 时界面保留草稿并给出重载当前记录或继续编辑的选择。
- 关闭未保存内容提示；保存完成后返回原筛选、滚动位置与关联上下文。
- 跨视图一致：写入成功后宿主推 records 数据源订阅者与变更通知，所有卡片与详情按同一份存储更新。

## 归档、回收站与永久删除

- 归档：`archived=true`，从默认列表收起，可恢复。
- 移入回收站：`deletedAt=now`，只在回收站显示，30 天内可恢复。
- 自动清除：读盘与写入时清除 `deletedAt` 早于 30 天的记录。这是已确认的保留期，回收站界面显示条数与「30 天后自动清除」。
- 永久删除：仅界面，明确范围确认后移除该条；不级联删除引用它的记录或材料。能力面不暴露永久删除。
- 到顶（条数或字节）阻止新建，提示先整理回收站或归档。

## 共享访问契约

复用现有能力、数据源与订阅机制，不新增桥消息。提供方沿用看板自己的 `widget-board`（与 `widget-board:usage`、`data.read`、`media.read` 一致，`usage.ts:538`、`data-read.ts`、`index.ts:184`）。

### 能力

| 能力 id | 用途 | 输入要点 | 返回 |
|---|---|---|---|
| `widget-board:records.read` | 读记录 | `{ kind?, ids?, includeArchived?, includeTrashed?, search?, source?, references?, offset? }` | `{ records, quota, total, truncated, nextOffset? }` |
| `widget-board:records.write` | 写记录 | `{ op, ... }`，op ∈ create、update、archive、restore、trash | `{ record, revision }` |
| `widget-board:records.draft` | 记录编辑草稿 | `{ op, draftId?, recordId?, form? }`，op ∈ save、load、remove | 保存的 `{ draftId, updatedAt }`、读到的 `{ draft }` 或 `{ removed }` |
| `widget-board:records.open` | 在看板页打开记录详情 | `{ kind, id }` | `{ opened }`；不在看板页时拒绝并说明 |

- 四项都不声明 permission，因此免授权（决定二，D6 无声明即不问人）。调用仍走 `POST /instance/<id>/call` 的既有校验链：组件在库→manifest.capabilities 声明→注册表解析→input 校验→执行→output 校验（`capabilities.ts:61-113`），body ≤64KB，超时与并发沿用提供方上限。
- `records.write` 的 update 必带 expectedRevision；create 不带。op=trash 移入回收站，可恢复；永久删除不在 op 集合里。每次写入宿主填 lastEditedBy。
- 一次读取最多给出 200 条、序列化后约 192 KB（消息上限 320 KB 的一部分），`total` 是筛选后的全部条数，`truncated` 表示只给了一部分，`nextOffset` 是下一页的起始位置；按 `offset` 继续读直到没有 `nextOffset`，不能把未返回的页当成来源缺失。`quota` 带条数、字节与九成提醒。默认只给活跃记录。`source` 与 `references` 用来读反向引用，由宿主按记录的前向引用现算，不双写：`source` 只含行动项指向组会、稿件或课题，`references` 接受任一种类与 id。
- 记录编辑草稿复用 `drafts` 存储的 record 目标；`draftId` 由组件保存在卡片实例状态里，跨刷新与重启保留，保存成功、放弃或移入回收站时删除。
- 元数据经 `capability-metadata.ts:78-100` 投影到 init，组件不必先发一次注定失败的调用（D32）。

### 数据源与订阅

- 新增数据源 `widget-board:records`，声明 read 与 subscribe，不声明 permission。卡片以 `source: 'widget-board:records'` 绑定，props 选 kind 与 filter，渲染对应的记录列表。数据源默认只推活跃记录（不含归档与回收站），props.kind 缺省时内置记录组件按自己的 id 取类型；归档与回收站视图由卡片按需走 `records.read`，免得每张卡一直拿着整份回收站。
- read 返回与订阅推送同一形状，按消费组件的 manifest.data 校验（`instance-operations.ts:81-109`）。subscribe 由宿主在任一记录变化时按订阅身份重算并推送；订阅身份含 props（`subscriptions.ts:87-95`），不同卡片各取各的视图。
- 订阅生命周期沿用现状：viewers>0、卡可见、组件在库才订阅，离开即退订（`subscriptions.ts:209-257`）。宿主不代读初值，由 subscribe 自推。

### 关联与导航

- 记录的 `related` 允许指向可关联类型（成员与模板除外），宿主只校验种类与引用形状，不要求目标已经存在；同一引用去重，记录不能关联自身，创建与更新都在写入队列内拒绝。
- 反向引用只按前向引用现算：`related`、行动项的 `source`、组会的 `derivedFrom`、毕业论文成果来源与课题问题条目里的 `actionId` 都算一条前向引用，重复关系只计一次。来源归档、移入回收站与永久缺失分别呈现，删除来源不级联删除引用方。
- 编辑器的统一关联选择器由运行时 `widget.createRecordRelations` 提供，内置组件与用户组件调用同一份实现；十一类记录卡都声明 `widget-board:records.open`。选择器按标题搜索、按类型筛选、分批读取并显示已归档与回收站标记；读取失败时保留已选关联并给出重试。
- 记录详情由看板页在插件自己的浮层里打开，经发起卡片的 `records.read` 读取，因此目标记录不必先有卡片；详情列出前向关联与反向引用，可逐级进入与返回，关闭后恢复原滚动与未保存的表单输入。预览与一次性快照里没有看板页，调用得到可见的失败说明。
- 数据源推送沿用旧形状，不携带 `nextOffset`，避免旧组件的 data schema 拒绝额外字段；分页游标只经按需读能力返回。

### 内置与用户组件等价

- 内置卡片与用户/市场组件都在 manifest 声明 `capabilities: ['widget-board:records.read','widget-board:records.write']` 或绑定 `source: 'widget-board:records'`，获得同一份访问。关联选择器经运行时公开的 `widget.createRecordRelations` 使用，不依赖内置组件专属能力。沙箱不变（D3），组件经 `widget.call` 与数据源访问，永远碰不到其他实例的私有 state。
- 免授权不等于无约束：input/output schema、字节与条数上限、修订冲突、lastEditedBy 追查都照旧。

## 导出与导入

- 现有 `.dshboard`（format2，`package.ts:154-188`）不变，不自动获得领域记录备份能力（产品规划）。
- 新增独立记录导出格式 `.dshrecords`：gzip JSON，`{ format: 1, exportedAt, scope: { includeArchived, includeTrashed, kinds? }, records: [...] }`。默认只导出活跃记录，归档与回收站由用户勾选。材料是内嵌 URL，随文本导出，不复制文件（决定三）。
- 实现走设置页的「记录备份」一栏与三条宿主路由：`POST /records/export` 回 gzip 文件，`POST /records/import/preview` 回条数、类型与生命周期分布，`POST /records/import` 整包一次写入。导入包按 gzip 读入，解压后超过 64 MiB 拒绝。
- 导入校验 format、schema 与配额；提供预览与用户选择。ID 冲突策略：包内每条记录 id 重映射为新 UUID，并把所有前向引用 id 经同一映射表重写，保留关联（沿用 `board-package.ts:114-130` 的全量重映射思路）；不覆盖无关的已有记录。指向包外且不存在 id 的引用保留为悬空，显示「来源缺失」。
- 成员与分工随记录一并导出：`member` 记录按普通记录进入包内，事项负责人、协作人、待确认人、会议参与者、评审人与接手人的成员 id 都经同一重映射表重写；成员停用状态与称呼照原样保留。旧包没有成员与分工字段时照常导入，字段缺省即「未填」。
- 可选按内容哈希去重（campus 合并的 duplicateKey 先例，`item-import` merge）；更新保留旧 id 与 createdAt。导入在写入队列内原子提交，核配额与修订，过期 409。
- 导出前明确包含范围；演示、截图、测试与分享用合成资料（产品规划私有材料一节）。
- `template` 记录按普通记录导出导入：引用重映射同样作用于记录本身，内置模板不进入包内，研究或运行记录的快照只存 id、版本与取值。

## 材料地址

- 首批仅 http/https，经 `isOpenableUrl` 判定（非空、≤2048 字符、可解析、协议白名单），由 `widget.open(url)` 请宿主开新标签页（D26）。不加 allow-popups，组件零导航能力。
- 不遍历个人磁盘，不自动抓取远地址校验可达性。失效提示分两种：记录引用悬空显示「来源缺失」；外部 URL 原样展示地址与说明，由人判断是否失效， malformed 地址在写入时即拒。
- 本地文件路径、宿主代开本地文件留到第二批，另立路径校验与授权规格。

## 状态转换回归清单

供 S02 起写成回归（字段与状态转换可写成回归是 S00 完成条件之一）：

- 行动项 status：todo↔doing↔blocked；任意→done；任意→cancelled；done/cancelled 可重开→todo。cancelled 与删除（trash）分别处理。
- 稿件 stage：idea→experiment→writing→internal-review→submitted→revision→accepted→archived；允许回退（如 submitted→writing），每次变更追加 stageHistory；archived 可恢复。
- 稿件投稿轮次与修回：轮次只增不覆盖旧轮；修回必须指向同稿件的一轮，删除该轮时连带移除其修回；修回状态 todo→doing→done，或 todo/doing→declined，已完成但缺改动或证据时界面显式留空。
- 论文章节与学位节点：章节 planned→drafting→revising→done，可回退；待补实验与学位节点 todo→doing→done，可回退；成果来源允许先写 id 后建记录，来源缺失时界面显示「来源缺失」，恢复来源后自动复原；学位要求与毕业资格不由宿主推断。
- 课程作业考试：todo→doing→done，可回退；补交标记只由用户勾选，不按日期推断；学期由用户维护，跨学期不自动合并，同名课程按学期分组显示。
- 其他事务：todo→doing→done，任意→cancelled；done 后可归档，恢复回到活跃；取消与归档是两件事，期限只参与排序与筛选。
- 生命周期：活跃→归档→恢复活跃；活跃/归档→回收站→恢复先前状态；回收站→永久删除（仅界面）或 30 天自动清除。
- 引用：删除来源记录后引用方保留 id 并显示来源缺失；恢复来源后引用复原；移除卡片不影响记录。
- 冲突：两页面并发更新同一记录，后到者带旧 expectedRevision 收 409 与当前记录；草稿保留。
- 容量：到 90% 提醒、到顶阻止新建；回收站计入配额；单条超 64 KiB 拒写。
- 持久化：写入后刷新与重启保留；导出再导入关联完整且不覆盖无关记录。

## 交互稿

端到端路径「新建稿件→写组会要点并关联稿件→记反馈→创建行动项→总览处理→完成附结果材料→回看稿件与会议状态一致」的设计稿随本任务提供，含卡片、详情、编辑、保存反馈、冲突、错误与恢复状态，浅深色可切换。浅深色由用户核对，未核对标 pending（体验验收每项证据第 5 条）。交互要点：

- 常用操作从对应卡片直接进入，新增记录不要求编辑 JSON；列表、摘要、详情用同一名称与状态。
- 编辑保留输入与焦点；保存中/已保存/失败/冲突可见，失败保留草稿；弹窗管理焦点，关闭返回触发处。
- 空态提示下一步；加载、无记录、筛选无结果、读取失败、来源缺失分别呈现。
- 拖动入口与内容按钮互不抢占，提供非拖动操作路径；窄布局保持主要操作可见。

## 未决与重审

- 课题作为图表目录、投稿轮次与修回逐条回复的关联对象留到后续批次；S11 起 `related` 已允许可关联类型（成员与模板除外）互指，课题问题条目也可创建并关联行动项。
- 本地文件材料、宿主代开与路径校验留到第二批。
- 记录提醒（触发、去重、时区、关页后能力）须独立说明，不承诺系统通知（产品规划行动项一节）。
- 单份存储拆分为每条一份的时机见存储一节重审条件。

## 证据索引

设计时核实的宿主现状（相对 `dsh-widget-board`，实施时以当时文件为准）：

- 存储与串行原子写入：`packages/host/src/workspace.ts:146-151,196-210,237-254`；看板形状与迁移 `packages/host/src/state.ts:104-114,312-332`；预算 `packages/host/src/limits.ts:9-18`。
- 数据源读取与授权：`packages/host/src/instance-operations.ts:81-109`；403 形状 `packages/host/src/permissions.ts:100-114`；授权绑内容哈希 `packages/host/src/grants.ts:142-149`。
- 能力调用链：`packages/host/src/capabilities.ts:61-113`；内置能力先例 `packages/host/src/usage.ts:538`、`packages/host/src/data-read.ts`、`packages/host/src/index.ts:184`；元数据投影 `packages/host/src/capability-metadata.ts:78-100`。
- 订阅：`packages/host/src/subscriptions.ts:87-95,209-257`。
- 结构化记录先例（每卡 state，本文改为共享存储）：`packages/model/src/campus/types.ts:6-26`、日期语义 `packages/model/src/campus/time.ts`。
- 草稿：`packages/host/src/drafts/store.ts`。
- 导入导出与重映射：`packages/host/src/package.ts:154-188`、`packages/host/src/media/board-package.ts:114-130`、`packages/host/src/share.ts:305-373`；campus 合并 `packages/host/src/item-import`。
- 编辑保存冲突：`packages/host/src/content/routes.ts:182-253`。

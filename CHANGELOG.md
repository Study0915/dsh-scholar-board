# 变更记录

本文件由 `npm run changelog` 从 `docs/changes/` 里待发布的条目生成，勿手改。一次改动在
`docs/changes/` 下加一个 JSON 文件，发布时由 `npm run changelog -- --release <版本>` 收进它自己
的版本段。

## [Unreleased]

[中文](#cn-unreleased) | [English](#en-unreleased)

<h3 id="cn-unreleased">新增功能</h3>

- 文献管理新增「标准」。按版本登记规范、条款笔记与变更请求，关联项目需求、研究方案、运行与交付物。首页可按编号查找版本，卡片内搜索可定位条目。已有文献组与旧版看板备份保留原布局，记录备份支持 standard 类型。
- 科研工作台沿用原版卡片和工具组合，页首可打开专注计时与日历计划。点击七日历筛选到期行动，在首页查看组会反馈、阅读位置、关联运行、稿件阶段和课题小问。保留已有布局和本地记录。

<h3 id="en-unreleased">New Features</h3>

- Literature now includes Standards. Track versions, clauses and change requests, then link them to requirements, experiments, runs and deliverables. Find versions by number or search inside the card to open a matching entry. Existing reading groups keep their layout, including when restoring a board backup. Record backups support the standard type.
- Research home reuses the original cards and tool groups. Open timers and calendars from the header, filter actions by due date over the next seven days, and review meeting feedback, reading positions, linked runs, paper stages and research questions. Existing layouts and local records are preserved.

## [0.8.1] - 2026-12-28

[中文](#cn-0.8.1) | [English](#en-0.8.1)

<h3 id="cn-0.8.1">新增功能</h3>

- 工具箱将番茄钟、清单、月历、用量、代码仓库等 34 张内置卡归入 11 个组合。首页可查找工具并打开对应标签。已有单卡可就地合并或拆分，保留已保存的内容和设置。六张科研卡和原布局继续可用。

<h3 id="en-0.8.1">New Features</h3>

- Tools organizes 34 built-in widgets into 11 groups for focus, calendars, usage, repositories and more. Home search opens the matching tab. Combine or split individual cards while keeping saved content and settings. The six research cards and original layouts remain available.

## [0.8.0] - 2026-12-27

[中文](#cn-0.8.0) | [English](#en-0.8.0)

<h3 id="cn-0.8.0">新增功能</h3>

- 科研工作台把 14 个组件归入六张任务卡，保留原布局。组会反馈可逐条转为行动，勾选进度、说明与未决问题生成下次提纲草稿。工具箱支持分类搜索，记录抽屉按任务分区，修复历史记录加载与切换详情时的草稿丢失。
- 首页查找可直达卡内功能、近期记录和指定编辑页。今日行动支持筛选、展开和补写完成说明。组会回顾可分组勾选，预览提纲后返回调整。保存记录或从详情返回时保留编辑页。

<h3 id="en-0.8.0">New Features</h3>

- Research home groups 14 widgets into six task cards and retains previous layouts. Convert selected feedback into actions and prepare an agenda from progress, notes and open questions. Tools now supports search and filtering. Record editors gain sections, historical views and draft retention during detail navigation.
- Search the home page for tools, recent records and specific editor sections. Filter and expand today’s actions, then add completion notes. Select meeting updates by group, preview the agenda and adjust selections. Save or return from details without losing the current editor section.

## [0.7.0] - 2026-12-27

[中文](#cn-0.7.0) | [English](#en-0.7.0)

<h3 id="cn-0.7.0">新增功能</h3>

- 小论文卡的投稿轮次增加期限、用户定义的材料检查表与冻结时间：检查项有稳定 id、标签、缺/已就绪状态与可选版本说明，一轮最多 40 项；冻结只写日期并锁住该轮的检查表、期限与版本控件，解冻由人再点一次，旧轮次不被后续编辑覆盖。修回条目增加审稿人称呼、意见编号、修改位置、回复草稿与不采纳理由，标为不采纳时理由必填；意见可转行动项，按稿件与修回条目 id 重复点击回到已有行动项。按选定轮次导出 Markdown，逐项列出检查表、缺失数、意见、改动、回复、证据标题与缺失项。毕业论文的章节可关联课题、稿件与研究记录，待补实验可写方案并指向行动项，完成状态仍由人维护。记录契约、宿主读写校验、检索、导出导入、两张卡片与单元测试同步覆盖，旧投稿记录照常读取。
- 升级 DeepSeek Harness 0.2.3+ 与 React 19 客户端契约：新增插件图标与双语元信息、右侧栏固定与浮窗、会话面板分栏、行尾徽标、操作卡片与宿主样式表托管；同时提供 Windows PowerShell 与 Linux/macOS 预构建包一键安装脚本，以及发布 tarball 的全包隐私扫描门禁。
- 横向项目卡的 project 记录增加需求与版本变更：每条需求有稳定 id、编号、标题、描述、版本、待确认/已确认/已取消状态、来源记录与材料、验收指标、单位、阈值、测试方法、关联事项和转行动项；需求变更只追加前后版本、原因、日期、影响、沟通依据与确认情况，旧版本不被原位覆盖。交付物可绑定需求及建立时的版本、单列测试报告、写明已知限制与实际交付日期，并保留每一次验收（通过与否、意见、待补事项）与冻结的材料清单快照；需求后来升级不改写旧交付的依据。项目事项、待确认问题与需求都可以转成共享行动项，按稳定来源去重。宿主校验、检索、导出导入重映射、项目卡列表与详情、编辑面板和单元测试同步覆盖，旧记录没有这些字段照常读写。
- 新增第十二类记录 member 与成员卡：成员有稳定 id、显示称呼、角色说明、启用状态与备注，同名允许，停用后仍可查询且不级联删除历史分工。行动项、组会与横向项目的事项增加负责人、协作人与待确认人，项目增加评审记录（对象/版本、评审人、日期、意见、决定与后续行动）与交接清单（接手人、进度、材料、操作说明、已知问题、待办与用户手动确认）。成员字段只作个人记录，不表示账号、权限或审批身份。宿主校验、检索、导出导入重映射、成员卡与项目卡编辑面板、内置组件画廊与单元测试同步覆盖，旧包没有成员与分工字段时照常导入。
- 重设计学术记录卡片与统一编辑体验：新增 520px 右侧滑出记录编辑抽屉（支持查看/编辑/新建、跨来源栈导航、修订冲突处理与快捷键保存），上线共享极简编辑部视觉套件与 16 周科研活跃热力图，并精简重绘全部 14 张学术记录与追踪卡片，让日常录入、勾选与阅读焦点一屏清晰。
- 新增文献智能收录、BibTeX 复制、日历 .ics 导出、跨学科模板与会话科研建议：文献卡单框识别 DOI、arXiv ID/链接与 BibTeX 并按 DOI→arXiv→URL 查重；支持一键复制规范 BibTeX 与导出隐私安全的 .ics 日历；新增 AI/机器学习训练与通用理工模板；DSH 会话提供只读检索与待确认写入建议工具，所有变更须经差异预览与逐项勾选确认后按修订号写入。
- 升级为四标签个人科研默认布局并提供可选示例数据：首次启动铺设「日常科研」「学业与项目」「效率工具」「组件画廊」四块看板（记录空白冷启动）；设置页支持一键载入或安全清理合成示例数据（仅删除示例清单 ID，不影响个人记录）；同步更新双语 README、实施计划与浅深色截图。

### 体验优化

- 逐卡调整课题、研究记录、毕业论文、横向项目、成员、课程和其他事务。突出待解问题、结论、章节进度、交付与近期事项。课程可从待办直达该项状态，事务可当场完成。
- 科研总览优先显示三条待处理行动和最近稿件期限。两张卡均支持快捷记录与就地完成，行动项卡的搜索和生命周期筛选收进「全部记录」。
- 文献阅读卡优先显示当前论文、阅读位置与最新笔记，支持快捷开始阅读和添加笔记；文献追踪可按需展开摘要，查重加入后打开共享记录。
- 运行记录突出最近记录及带单位的指标，复现配置按需展开；运行比较可以聚焦一个指标并展开查看完整口径。
- 组会卡可从最近一次会议直接准备下次组会，小论文卡突出近期截止与下一步，并可直接进入修回或投稿检查表。
- 首次安装的学术看板以总览、组会、文献、稿件和运行为主，正式记录从空白开始；升级后读取用户原有布局。

### 问题修复

- 发布管线沿用 CHANGELOG 里已有的版本段：打包的版本已经由发布提交写进 CHANGELOG 时，不再插一个只有占位说明的空段，发布说明取完整原文；这一版还有待发布条目时直接报错，不丢条目。
- 限制科研检索与导出的范围，移除会话链接里的认证信息、查询参数与片段，隐藏日历标题中的路径和网址。并发确认建议或载入示例时避免重复创建记录。修复 Windows 盘符路径校验和备份操作的错误提示，并为画廊卡片分开计算文档加载和握手的等待时间。
- 从 GitHub 安装时，脚本将对应版本的下载地址交给 DSH。后续更新插件或恢复依赖时，配置仍指向可用的安装来源。

<h3 id="en-0.7.0">New Features</h3>

- Manuscript submission rounds now carry a deadline, a user-defined material checklist and a freeze date: each check has a stable id, label, missing/ready status and optional version note, up to 40 per round; freezing records the date and locks that round's checklist, deadline and version controls until a person unfreezes it, so older rounds are not overwritten by later edits. Revision items gained reviewer, comment number, location, reply draft and a decline reason, which is required when an item is marked declined; an item can be converted to an action, and repeated clicks return to the existing action for the same manuscript and item. A selected round exports to Markdown with the checklist, missing count, comments, changes, replies, evidence titles and missing items. Thesis chapters can link topics, manuscripts and research notes, and experiments can record a plan and link an action, while completion stays manual. Contracts, host validation, search, export/import, both cards and unit tests cover the new fields, and older submission records still load.
- Upgrades to DeepSeek Harness 0.2.3+ and React 19 client contracts with plugin icon and bilingual manifest metadata, right sidebar pinning and floating windows, session panel section, sidebar trailing badge, action cards, and host-managed stylesheets; adds Windows PowerShell and Linux/macOS one-command prebuilt tarball installers plus full-archive tarball privacy scanning in release builds.
- Project records now carry requirements and versioned requirement changes: each requirement has a stable id, number, title, description, version, pending/confirmed/cancelled status, source records and materials, acceptance metric, unit, threshold, test method, linked tasks and an action link; changes only append the from/to versions, reason, date, impact, communication basis and user-recorded confirmation, never overwriting older versions. Deliverables can bind requirement ids with the version at creation time, list test reports separately, record known limitations and the actual delivery date, and keep every acceptance (pass/fail, opinion, pending items) plus a frozen material snapshot, so a later requirement upgrade does not rewrite the basis of an older delivery. Project tasks, open questions and requirements can each become a shared action, deduplicated by stable source. Host validation, search, export/import remapping, the project card list and detail view, the editor and unit tests cover the new fields, and older records without them still load.
- Adds the twelfth record kind, member, with a member card: stable id, display name, role note, enabled flag and note; duplicate names are allowed, disabled members stay queryable and never cascade-delete past assignments. Actions, meetings and project tasks gain an owner plus collaborators and confirmers, and projects gain reviews (target/version, reviewer, date, opinion, decision and follow-up) and handovers (receiver, progress, materials, instructions, known issues, todos and a user-recorded confirmation). Member fields are personal notes, not accounts, permissions or approval identities. Host validation, search, export/import remapping, the member card and project editor, the built-in gallery and unit tests cover the new fields, and older packages without members or assignments still import cleanly.
- Redesigned academic cards and unified record editing: added a spacious 520px right slide-over record editor drawer (view/edit/create modes, cross-source navigation stack, conflict handling, and keyboard save), introduced a shared minimalist editorial runtime kit and a 16-week research activity heatmap, and simplified all 14 academic record and feed cards for focused daily capture and reading.
- Added smart literature capture, BibTeX copy, .ics calendar export, interdisciplinary templates, and chat agent scholar proposals: the literature card detects DOI, arXiv ID/URL, and BibTeX with DOI→arXiv→URL deduplication; added deterministic BibTeX copy and privacy-safe .ics export; added AI/ML training and General STEM templates; added read-only search and confirmation-gated proposal tools for DSH chat sessions with inline diff approval and revision checks.
- Upgraded the fresh-install workspace to four personal research tabs and added optional synthetic sample data: Daily Research, Study & Projects, Utility Tools, and Widget Gallery (blank cold start for records); Settings offers safe load/clear buttons for synthetic sample records tracked separately so personal records are never touched; refreshed bilingual READMEs, implementation plan, and light/dark screenshots.

### Improvements

- Updates topic, research, thesis, project, member, course and errand cards to surface questions, findings, chapter progress, deliverables and upcoming work. Jump from a course deadline to its status or complete an errand in place.
- Research overview prioritizes three open actions and the next manuscript deadline. Both cards support quick capture and completion in place. Find search and lifecycle filters under All records on the Action items card.
- The literature card shows the current paper, reading position and latest note, and offers quick reading and note capture. Expand abstracts in the paper feed and open the saved shared record after duplicate checks.
- Run records highlight the latest state and metric, with reproducibility settings on demand. Run comparison can focus on one metric while retaining full comparison conditions.
- Prepare the next meeting directly from the latest one. See the upcoming manuscript deadline and next action, with direct access to revisions or the submission checklist.
- New Scholar workspaces start with the overview, meetings, literature, manuscripts and runs, with an empty record store. Existing workspaces keep their saved layouts.

### Bug Fixes

- The release pipeline reuses the version section already in the CHANGELOG: when the packaged version was recorded by the release commit, it no longer prepends a placeholder-only section and the release notes use the full text; pending fragments for an already recorded version now fail the run instead of being dropped.
- Validate record search and export scopes, strip credentials, queries and fragments from literature links sent to chat, and hide paths and URLs in calendar titles. Prevent duplicate records during concurrent approvals and sample loads. Accept Windows drive paths, show backup errors and separate gallery document loading from handshake timeouts.
- The installers pass the versioned GitHub download URL to DSH so the profile retains a usable source for plugin upgrades and dependency restores.

## [0.5.0] - 2026-11-15

[中文](#cn-0.5.0) | [English](#en-0.5.0)

<h3 id="cn-0.5.0">新增功能</h3>

- 看板多出第二种排列：整齐行列。卡片按保存的顺序逐行铺开，同一排的卡片等高，行列间距一致；期望的跨列数与高度存在看板上，像素坐标每次按当前窗口宽度与根字号现算，窗口变宽变窄都不用重新摆。看板数据格式升到版本 3，旧看板读出来仍是自由位置，新建的看板默认用整齐行列。下方菜单多一枚「排列模式」：一键在两种排法之间切换，第一次切到整齐时把屏幕上的阅读顺序存下来，再切回去还是那份自由位置。整齐模式里拖动是调整顺序，缩放横向改自己的跨列数、纵向把整行抬到同一档；卡片与组卡的增删会同步维护顺序。布局与排列共用一套修订号并发规则，两个窗口同时改时后到的提交收到 409 与当前快照。
- 看板上可以直接创建与编辑卡片内容：下方菜单与组件库头部多了「创建卡片」，选一个模板（文本笔记、待办清单、常用链接、日期倒计时，或从组件库里挑任意组件）之后按组件自己声明的 schema 填内容，右边是真实的渲染预览，一次提交才建出实例。表单能编辑字符串、数字、布尔、枚举、日期、时刻、多层的对象与数组；数组项可以加、删、上下移动，表单不支持的写法给一个显式的 JSON 入口并说明原因。卡片设置里多了「编辑内容」，按读到的修订号保存，冲突时保留输入并给出重新读取与另存为新卡片两条路。宿主新增 `POST /boards/<id>/compose`、`GET|POST /instance/<id>/content` 与 `GET /library/<id>/form` 三条人工内容路由，请求体 128KiB，props、data 与 state 分别按 schema 校验，单卡状态、整板状态与握手消息的额度各报一次。
- 新增「文献阅读」卡：按待读、在读与已理解整理标题、作者、刊会、年份、来源地址、自己的理解与问题，列表可搜索、按阶段筛选、归档与移入回收站，详情支持草稿与修订冲突；文献追踪卡每行新增「加入工作台」，订阅条目由你点选才变成待读文献，摘要不写入理解，同一来源地址不会重复加入。记录类型、检索、导出导入与配额一并支持文献。
- 新增「研究记录」卡：按推导、仿真与实验记下研究问题、环境、随机种子、参数与指标（名称、数值与可选单位）、结论和结果材料；列表可按做法筛选、搜索、归档与移入回收站，详情支持草稿与修订冲突。缺失的环境、种子、参数与指标显示「未知」，参数与材料只是记录，不执行实验程序。记录类型、检索、导出导入、配额与内置组件画廊一并支持研究记录。
- 第一次启动新增「学术看板」（我的看板之后、组件画廊之前）：组会汇报 Markdown 翻面组卡、投稿倒数、日历、学术入口导航（arXiv、eess.SP、physics.optics、Optica、IEEE Xplore）、待办、项目里程碑与文献阅读清单。倒数不写日期、里程碑与清单留空，种子不虚构事实；看板被删光后补上的仍是「我的看板」（D21 不变）。
- 新增内置组件「日期倒计时」：名称、日期、时刻、全天、时区与一行备注，读成距目标还有几天几时几分，到点之后改成已经过去的说法。Luxon校验IANA时区和夏令时边界；非法时区及不存在的时刻显示原因并停止计时，重复时刻须填写明确的UTC偏移分钟。分钟精度，每15秒重算一次，暂停时停掉计时器。
- 组件库浮窗按角色分成三个区：示例、内置与市场。新增两个组件来源：`example`（包内 `packages/widgets-examples/`，给 agent 的写法样例）与 `market`（市场插件装进来的组件，落在 `$DSH_HOME/widget-board/market-widgets/`）。加载顺序是内置 → 我的 → 市场 → 插件 → 示例，同 id 先到者胜。`widget_catalog` 可以按这两种来源过滤。「市场」区显示已接入的市场提供方给的条目；没有提供方时显示固定的空状态。
- 「小论文」卡新增图表目录、逐轮投稿与修回事项：每条修回指向具体的一轮投稿，记录反馈、改动与 http/https 证据材料，列表行显示图表数、投稿轮数与待改条数。删除一轮投稿会连带移除该轮修回；已完成但没写改动或没附证据时显示「未记改动」「未附证据」，不补写成结论。搜索覆盖图表编号与标题、刊会与修回反馈，导出导入保留三个数组。
- 新增「组会记录」卡：按日期列出组会，标题、汇报要点、讨论反馈、未决问题与 http/https 材料链接；列表可搜索并切换活跃、归档与回收站，详情直接编辑，输入时自动存草稿，保存失败保留输入，修订冲突可以载入最新记录。记录由宿主共享保存，移除卡片不删除记录，回收站里的记录三十天后自动清除。设置页新增记录备份：导出 .dshrecords，导入前预览条数并给每条记录分配新 id，保留包内关联、不覆盖已有记录。
- 新增按需加载的源码编辑器、独立草稿和真实沙箱预览。源码默认另存为独立用户组件，可保留当前卡片的内容与布局；明确选择更新全部实例后按 expectedHash 检查并发。组件写入、工具和导入共用来源保护与目录交换，二进制资源保持原字节。预览只更新局部状态，拒绝正式动作、能力调用和通知，并在关闭或过期时释放。
- 新增「行动项」卡：组会反馈可以生成行动项并保留来源；清单按活跃、完成、归档与回收站切换，活跃里可按逾期、无期限与受阻筛选；详情支持状态、期限、阻碍与完成说明、结果材料、草稿与修订冲突，行尾可以快捷完成或重开。组会卡可以从上次会议准备新提纲，沿用未决问题、列出未完成事项而不复制成新任务，并把提纲复制为 Markdown。
- 新增一组给 agent 的示例组件：`example-basic`（最小目录）、`example-props`（props 与设置弹窗）、`example-data`（data schema 与空态）、`example-state`（setState 与暂停恢复）、`example-action`（动作与失败原因）、`example-size`（盒子契约）、`example-asset`（资源引用）。它们在组件库的「示例」区，`widget_catalog` 按 `source: "example"` 列出并给出目录路径；widget-authoring 技能里有「想学什么 → 看哪个示例」的对照表。
- 创建器支持本地图片：受限解码、静态 WebP、按实例归属的分块读取与完整看板媒体备份；旧看板包继续可读。组件导入失败的恢复与源码保存共用目录队列，避免回滚覆盖并发保存的新版本。
- 新增「毕业论文」卡：章节进度、已有成果来源、待补实验与学位节点放在一张卡里。成果只记来源记录 id，来源缺失时显示「来源缺失」；学位节点与实验进度由你维护，卡片不预设学校规则，也不判断毕业资格。列表显示章节进度、未完成实验与最近的学位节点，支持搜索、归档与回收站；记录类型、检索、导出导入、配额与内置组件画廊一并支持毕业论文。
- 新增「小论文」与「科研总览」卡：小论文记录研究问题、阶段与阶段历史、下一步、阻碍、目标刊会与投稿期限，阶段可前进或回退并写说明，可关联组会、行动项与材料，不显示完成百分比；科研总览一页列出近期行动项、最近组会与活跃稿件，行动项可就地完成、来源会议就地展开，也可以快速记一条行动项。两张卡从组件画廊添加，默认看板不变。
- 组件市场：宿主服务新增 `registerMarketProvider`，插件实现 `list()` 与 `fetch()` 交出远端条目与包；安装走 `POST /library/market/install`，依次核对大小与 sha256、解包校验、包内 id 与条目一致、索引声明与包内声明一致，再检查来源冲突后写进市场来源目录并记录来源。市场条目的 id 必须带作者域（`<作者域>.<名字>`），本地组件继续用扁平 id；已有本地组件同名时拒绝安装并说明来源。提供方读取有 15 秒超时、最多 256 条，失败只影响市场区。
- 新增「横向项目」卡：需求摘要、个人负责事项、交付物与版本、沟通结论、验收节点与待确认问题放在一张卡里，可关联会议、行动项、稿件与材料；默认模板不收合同金额、报价与付款节点等敏感业务详情，事项与节点状态由你维护，卡片不判断合同履约。列表显示未完成事项、待确认问题、最近的验收节点与首个交付物，支持搜索、归档与回收站；记录类型、检索、导出导入、配额与内置组件画廊一并支持横向项目。
- 新增校园事务卡：三种学习阶段、四校公开入口与原创图案、通用和自定义学校；手动管理事项、里程碑、常用链接以及本地背景和图标。全天日期与精确时刻保留 IANA 时区，夏令时重复时刻需选择偏移。管理界面复用内容编辑器与修订冲突保护；每张卡最多一百条事项、十二个入口及64KiB状态。
- 新增「课程」卡：学期与起止日期、课程号、教师、上课时间、学习笔记、作业与考试（含补交勾选）、关联会议 / 行动项 / 稿件与材料。列表按学期分组，有起止的学期按开始日期从新到旧，活跃视图顶部的「近期事项」把各门课未完成、有日期的作业考试按日期排在一起；课程不计学分、不校验培养规则，补交只按勾选记录、不按日期推断。记录类型、检索、导出导入、配额与内置组件画廊一并支持课程。
- 组件市场原型：索引格式 1 的 JSON Schema、原生 HTML 的浏览页与两个示例包挂在 GitHub Pages 的 `market/` 子路径下。`npm run market` 从仓库里的组件目录重新打包并改写索引；`node scripts/market.mjs --check` 核对索引与包（sha256、字节数、包内 id 与版本、尺寸族、声明），在 `npm run verify` 与 Pages 部署前各跑一次。
- 校园卡支持 CSV/ICS 文件交换：明确确认字段映射与时区、逐行修正或跳过、重复项更新或保留，以及带修订校验的原子导入。导出可选事项类型和完成状态，保留日期语义及受支持的日历扩展字段。
- 新增「其他事务」卡：自定义类别、状态、期限、说明与材料，按期限从早到晚查看，可筛选逾期、七天内与无期限；今天同时算进逾期与七天内，没期限的排在后面。完成与取消是两种状态，完成后可以归档。记录类型、检索、导出导入、配额与内置组件画廊一并支持其他事务。
- 提供方接入改成一个把手管一个提供方：服务新增 `registerProvider`，返回的把手一次挂上组件目录、数据源、动作、能力、市场与原生组件，子注册不写版本与提供方名；旧入口继续接受版本 2 与 3，同一侧同一个提供方只有一个活动把手，新旧入口不能混用。服务与把手都报 `supportedApiVersions`、`features` 与 `supports`，首版四项按侧给出；新把手挂的组件目录、市场组件与原生组件的 id 必须写成 `<作者域>.<名字>`，本地组件与既有记录保留扁平 id。新增 `dsh-widget-board/provider` 纯值 SDK，构造并校验注册入参。读取与动作每次 15 秒、能力 1 到 25 秒、每个提供方 8 个并发，组件、数据源、动作与能力的上限是 128、64、64、64，占满执行槽时立即拒绝而不排队；宿主按提供方记录注册数、失败、超时与可用性，设置页列出这张表。停用或卸载时这些注册与授权一起撤下，卡片保留并显示不可用，装回来恢复。
- 校园卡增加看板内提醒：支持0、1、24、72小时提前量及到期节点，全天事项在事项时区09:00提醒。每分钟检查，离屏暂停、恢复补查；先确认去重记录保存，再合并通知，保存失败可见且停止该轮通知。已完成、取消或关闭提醒的事项不通知，多窗口可能各自提醒。
- 组件能拿到能力元数据并按需读一次数据源：握手时带上每一项能力的标题、说明、参数与结果 schema、权限与现在可不可用，`widget.capabilities` 仍是可用名的数组；新增能力 `widget-board:data.read`，manifest 的 `source` 与 `sources` 是允许读的源，读回来的数据不改写卡片。能力调用的参数可以整个省略：声明了 input schema 的按空对象校验，没声明的提供方仍收到 `undefined`。数据源新增可选的 `subscribe`：卡片可见时由它持续推数据，离开视口退订，props 变化时先退订再按最新的一面重订；推上来的数据按组件 schema 校验后走与读取同一条写入路径。内置的运行成本卡与最近 Token 用量卡改用它：运行成本在可见期间每 5 秒一份新采样，「再测一次」经按需读拿一份，Token 卡按会话事件推、另有一条 10 秒的节奏。
- 内置的「改动」卡接上了真实的 Git 改动：新增数据源 `widget-board:git.diff`，卡片可见时每 5 秒读一次本地仓库的未提交改动，工作区干净时退回最近一次提交。读哪个目录由卡片设置里的「仓库路径」决定，留空时跟随当前活跃会话或第一个工作区。目录不是仓库、还没有第一次提交或 Git 读不出来时给一份空改动，卡片显示「暂无改动」。改动按文件分组：宽盒子左边给一份文件清单，点一个文件右边就换成它；窄盒子与常规盒子把每个文件收成手风琴的一节，默认只展开第一个文件。
- 其余数据展示与交互卡片全部接上真实的宿主数据源与卡片内交互：时间线绑定 `widget-board:git.log` 读本地仓库的最近提交；列表绑定 `widget-board:sessions.list` 列出活跃会话与工作区；图表与数字绑定 `widget-board:usage.chart` 和 `widget-board:usage.stat`，按会话日志给出最近 7 天每日调用或 Token 趋势以及环比；表盘与进度绑定 `widget-board:capacity.items`，按机器内存、磁盘空间与看板状态额度给出真实占比；表格、键值与 JSON 分别绑定 `widget-board:providers.table`、`widget-board:runtime.kv` 与 `widget-board:board.json`，报告提供方健康记录、运行环境与当前看板快照；链接绑定 `widget-board:repo.links` 识别仓库远端，支持点一行在新标签页打开，也能在卡片里增删自定义书签并存进状态；月历支持点日期格在卡片底部添加或清除持久化日程；Markdown 支持绑定 `widget-board:markdown.doc` 按路径读仓库文档或在设置里填内容；图片支持在设置里切换光晕点阵、几何网格与极光波浪三套封面；同时卡片缩放按屏幕与看板高度动态放开上限（超过 30rem 后按 2rem 一档延伸至最高 240rem），任意列的卡片向右拉宽时自动向左扩展跨满全屏。
- 新增内置组件「文献追踪」：按 arXiv 分类订阅新稿，一行一篇，标题、作者、提交日期与一行摘要，点一行在新标签页打开 abs 页；分类与条数在卡片设置里填。它用宿主代发的 `http` 数据源，manifest 的 `request.format` 写 `atom`：宿主请求 Atom 接口并按 XML 解析成结构化对象交给卡片，`entry`、`author`、`link`、`category` 统一成数组。解析前拒绝带 `DOCTYPE` 的文档、核对根元素是 Atom 命名空间下的 `feed`；不写 `format` 的组件仍按 JSON 读，缓存按地址与格式分开存。等待、空分类与读不到三种状态分开画，读不到不会显示成「没有新稿」。新装时它铺在「学术看板」的第四行，占满三列。
- 九类记录卡共用一套关联选择器：按标题搜索、按类型筛选、勾选与移除关联，已归档与回收站来源分别标注，读取失败保留关联并给出重试。新增 `widget-board:records.open` 能力与看板内的记录详情浮层，可查看前向关联与反向引用、逐级返回并恢复原滚动与表单输入；目标记录不必先有卡片。查询支持 `offset` 与 `nextOffset` 分批读取和按 `references` 查反向引用，只按前向引用现算、不双写；事务记录也能关联，运行时向用户组件公开 `widget.createRecordRelations`。
- 新增「研究课题」卡：把研究问题、目标、假设、当前判断与下一步放在一起，问题条目按待解、调查中与已解决记录，并可为一条问题创建行动项。转任务重复点击只建出一条，行动项保留课题与条目来源；关闭问题与完成行动项分别记录，卡片不把行动项完成当成问题解决。课题可关联十类记录与材料，详情聚合前向关联与反向引用；列表支持搜索、归档与回收站，详情支持草稿与修订冲突。记录类型、检索、导出导入、配额与内置组件画廊一并支持课题。
- 新增「运行记录」卡与第十一类记录 `run`：按研究方案记录状态、代码仓库与提交、数据集及划分版本、检查点、实际配置、环境、种子、评估集合、起止时间、观测指标、产物与失败原因。每条结果区分单次运行与统计汇总，汇总可引用来源运行并写明方法、样本数与离散度，没有原运行时可显式标记手工汇总；单次结果与汇总的口径分开保存，不编造种子。研究卡补充目的、假设与步骤，并列出以它为方案的运行，可一键新建一条计划中的运行；复制为计划不带结果、状态、时间与产物。记录类型、检索、导出导入、配额、关联选择器与内置组件画廊一并支持运行记录。
- 新增实验模板：研究记录与运行记录可套用内置的信号处理、光检测与语音识别模板，也可新建、编辑与删除自己的模板。模板按输入、配置与指标列出字段，说明填写时机与单位；应用后按角色写入参数、配置、指标、种子、评估集合与环境，同名字段替换且空值跳过。方案与运行保存应用时的模板版本与取值，模板后续改名、改字段或删除都不会改变旧记录。个人模板就是第十二类记录 `template`，复用存储、配额、草稿、归档回收站、导出导入与备份；模板不参与关联，也不执行任何代码。记录类型、检索、导出导入与内置组件画廊一并支持模板。
- 新增运行比较视图与结论证据。运行比较选两到八条运行并标记基线、消融或其他方案，逐行对照数据划分、环境与预处理、配置与训练预算、检查点、种子、评估集合、代码来源与统计方法；不同与未知分别标出，只有用户确认同口径、数值和单位一致时才按指定方向给出差值，单位不换算、多组种子均值不当单次值、零基线不给相对提升，也不排名。研究记录的结论补充依据、适用边界与结论证据：证据引用记录类型、id 和引用时的修订号，可选到条目、材料与依据摘要，来源被修改后显示「来源已更新」而冻结的修订号不变，来源缺失、归档与回收站分别标记。稿件图表可引用对应运行、记录数据材料、写明绘图代码仓库与提交，并补充结论说明；图表编号保留原形，不因排序自动重编号。记录契约、反向引用、检索、导出导入与内置组件画廊同步覆盖新字段与新卡片。
- 深化文献标识、阅读记录与订阅去重。文献记录增加 DOI、arXiv 主 id 与版本、预印本/正式发表/其他形态、版本关联与阅读条目；阅读条目保存稳定的 id、实际读到的章节或页码、笔记、理解、疑问、待复现事项与日期，问题可转成行动项，同一条目重复转时回到已有事项。文献卡可编辑这些字段、逐条记录阅读位置，阶段仍由用户维护，读了几节不会自动算全文已读。文献追踪卡保存订阅名称、查询条件、来源与分类；查询留空时按分类组成 cat:<分类>，宿主把默认值里的占位符再展开一层，旧卡片只存分类也照旧读得到。加入工作台先按 DOI、再按 arXiv 主 id、再按来源地址（忽略版本号）查重，标题相近只作候选；撞上重复时预览原因与双方字段，由用户选择保留现有、补充缺失字段、建立版本关系或仍要加入，不从同标题直接删除记录。全部加入逐条进行，需要确认的行留给用户，失败的那一条把原因写在按钮提示里。记录规格、检索、导出导入与内置组件画廊同步覆盖。
- 文献卡接入 DOI 查询、Zotero 只读与本地材料引用。DOI 查询由宿主能力 literature.doi 完成：先规范化 DOI，再向 Crossref 取候选元数据，按规范化后的 DOI 缓存十分钟，人按刷新可跳过缓存；429 原样带回 Retry-After，404、请求失败与格式不对分开提示；联系邮箱只有卡片设置里填了合法地址才进查询串，不从身份或本机配置取。候选按字段逐项补入，已有内容要先点选替换，理解、问题、阅读条目与材料不受影响。Zotero 由 literature.zotero 只连本机 127.0.0.1:23119，默认关闭、在卡片设置里手动启用，库、分类、条目三级读取并预览，离线、403、超时与无匹配分别提示；导入只填空白字段，来源以提供方、库、条目 key、接口版本与读取时间写进文献的 external，外部版本与本地修订号分开。材料引用区分网页与本地路径，新增用途、设备标签、材料版本与核查日期；本地路径只存文本，可在界面复制，不交给 widget.open、不执行，也不扫描磁盘。materials.device 只报平台，不报主机名与用户名，设备标签由用户自己起名；换设备打开时提示路径不在本机。导出导入仍只带引用与路径文本，导入预览统计本地路径条数。记录规格、检索、模板与内置组件画廊同步覆盖。组件 manifest 因此新增可选 styles：样式可以拆成多份，按顺序接在 style.css 之后。

### 体验优化

- 会话里的 agent 不再收到插件注入的系统提示段：看板的存在与使用边界只写在 widget-authoring 的技能描述里，其余任务不被告知看板。描述写明什么时候该碰看板（用户点名看板、卡片、组件，或要改的卡片已经在板上）、看板归用户所有（未经请求不新增、删除、重排卡片，也不改既有卡片的 props 或数据源、不向它推数据；改前读回、改后确认），以及请求缺宾语时先查状态证据再澄清。工具清单只留在 skill 里，七个工具与「放卡与改卡是同一个工具」的说法一致，翻面组整组移除、换数据源只读一次与刷新策略也写进了指南。
- 统一卡片与编辑界面的宿主字体、正文层级和留白；普通正文在宽高变化时保持字号，紧凑盒子使用同一套内边距与标题档位。补充共享视觉契约和真实沙箱排版检查，保留时钟、倒计时主读数与图表的专用比例。
- 看板标签就地管理：每块标签右边多一个更多按钮，悬停或键盘聚焦时出现，右键标签也打开同一张菜单。菜单里可以给这块看板改名或删掉它，从别的标签打开不切换当前看板，关掉之后焦点回到按下的那枚按钮。改名弹窗预填当前名字，空名字就地报错，上限八十个字符（界面与宿主读同一份判定），中文输入法组合期间的回车不提交，保存失败时输入原样留在框里。删除确认写出看板标题、几格与几张卡片，删的是最后一块时说明会补一块空的；删掉哪一块之后显示哪一块由宿主决定。
- 握手把这张卡可用的能力告诉组件：`init` 消息带上 `capabilities`（manifest 声明过、宿主当前解析得到的那些），运行时暴露为 `widget.capabilities`。热力图卡按它筛掉没装插件提供的能力，不再先发一次注定失败的调用再回退。

### 问题修复

- 创建卡片与编辑内容弹窗补齐间距令牌，恢复表单、模板和预览的留白；输入控件统一使用宿主字体与正文行距。
- 卡片设置保存完成后，「已保存」现在通过状态区域播报给读屏软件；保存反馈的视觉与位置不变。
- 主题切换时卡片不再被整页快照拍进去，切换本身轻了；新配色按圆点扫到各张卡的时刻分批推送，发起切换的卡片立即换、圆外的卡片留在旧配色，转场结束时全部换好，不再出现圆点还没到、卡片先变了的情况。转场被跳过、页面切走或宿主迟迟不让转场开始时，页面上的标记、卡片暂停与扣住的令牌都会收回。
- 天气卡读取失败时保留上次数据，状态条写明「更新失败：原因」或「数据可能已过期」，并可以就地重试；重试经宿主既有的读取与写入路径，成功后更新卡片与上次成功时间。首次读取失败时显示原因与重试，不再只留一句「暂时无法获取天气」。本地验收改用组件样例经正常数据入口写入，不再等 Open-Meteo；在线核查单独运行。
- 看板管理菜单恢复操作焦点，动效使用统一曲线。整齐模式在自身格子内拖动时保持顺序，窄屏纵向缩放保留期望宽度。组件通过既有端口确认初始化，零高度正文不再超时重载。可选能力调用预检提供方，正式调用继续核对授权。运行成本和今日运势缩略图在矮盒中保留主要内容。市场组件安装串行检查冲突，目录与来源记录失败时恢复；损坏来源表保留原文件。看板备份可在全新目录恢复市场组件，保持原始哈希和只读来源。已安装市场组件在没有提供方时仍可从组件库添加。完整发送请求后断连会中止提供方调用，取消的读取不写回看板。
- 校园卡缺失图片时保留默认图案和不可用提示；普通事项状态更新不会清空仍然有效的媒体错误。保存提示仍优先显示，保存结束后恢复媒体提示。
- 静态演示将需要真实宿主数据的热力图换成年度进度卡，保留原盒子；补齐经过校验的可见性上报与已有卡片的空请求日志读取，避免演示页构建失败和缺失路由错误。
- 修复组件文档分段加载时提前握手造成的初始化丢失：运行时在文档解析完成后通知父页面，确保组件脚本已登记状态、数据和尺寸订阅，番茄钟重载后能够恢复保存的计时。
- widget_place 工具支持用空字符串解绑数据源，保留已有卡片数据，保存并重启后仍保持解绑。CI 同时检查 main 与 master 分支的推送。
- 客户端保存状态、推送数据、执行动作和授予或撤销权限时读完成功响应体，释放请求资源；补齐真实宿主回归。固定字段文案测试的文档语言，使英文环境的 CI 正确执行中文断言；变更通知冒烟按完整首条消息判断，兼容网络合帧与分帧。
- README 的安装命令补上 --profile：dsh plugin add 不带 profile 会直接报缺少必需参数。演示链接改指本仓库的在线页面。

### 其他变更

- 新增发布管线：计划任务完成并合入 main 后，自动把当前源码打成插件包并挂进草稿 Release；草稿由维护者确认后手工发布，小改进升 minor、巨大更新升 major。
- 从 Nwflower/dsh-widget-board（MIT）分叉为独立插件 dsh-scholar-board：包名、子包 scope、插件行、样式类名与语义属性统一改名；安装改为 dsh plugin add github:Study0915/dsh-scholar-board。上游版权与许可声明完整保留，第三方依赖许可盘点补齐 Ajv、schemastery、semver、React，并为随组件目录带的 lunar-javascript 记上版本号，补入 sharp 与 schemastery 附带的传递依赖。
- README 重排为功能表、记录机制、看板能力与安装入口，组件编写细节移到 docs/widgets.md。
- package.json 补上 repository 与 homepage；根目录增加 screenshots.json，供市场展示与 README 一致的截图。

<h3 id="en-0.5.0">New Features</h3>

- The board gains a second arrangement: aligned rows. Cards flow row by row in a saved order; cards in the same row share one height and the row/column gaps match. Only the wanted column span and height tier are stored — pixel positions derive from the current window width and root font size, so resizing never asks you to re-arrange. The board format moves to version 3: existing boards stay free-positioned, new boards start aligned. The dock menu gains an arrangement toggle; switching to aligned captures the on-screen reading order once, and switching back restores the saved free positions. In aligned mode dragging reorders cards, horizontal resize changes the card's own span, vertical resize lifts the whole row one tier; adding or removing cards keeps the order intact. Layout and arrangement share one revision-based concurrency rule: a late submission from another window gets a 409 with the current snapshot.
- Cards can be created and edited on the board: the dock menu and the library header gain "Create card", which picks a template (text note, to-do list, bookmarks, date countdown, or any widget from the library) and fills in what the widget's own schema declares, with a real rendered preview; the instance is written in one submit. The form edits strings, numbers, booleans, enums, dates, times, nested objects and arrays; array items can be added, removed and reordered, and schemas the form cannot render get an explicit JSON editor with the reason. The card settings gain "Edit content", which saves against the revision it read, keeps the input on conflict, and offers reload or save-as-new-card. The host gains three human content routes — `POST /boards/<id>/compose`, `GET|POST /instance/<id>/content` and `GET /library/<id>/form` — with a 128KiB body limit, per-schema checks for props, data and state, and separate reports for the single-card, whole-board and handshake budgets.
- Adds the Literature card: organise papers by to read, reading and understood with title, authors, venue, year, source link, your own understanding and questions; the list searches, filters by stage, archives and trashes, and the detail supports drafts and revision conflicts. Each paper-feed row now has Add to board, so a feed entry becomes a paper to read only when you choose it; the abstract never becomes your notes and the same source link is not added twice. Records, search, export/import and quota now cover literature too.
- Adds the Research notes card: record a derivation, simulation or experiment with the research question, environment, seeds, parameters and metrics (name, value and optional unit), conclusion and result materials; the list filters by method, searches, archives and trashes, and the detail supports drafts and revision conflicts. Missing environment, seeds, parameters and metrics show as unknown, and parameters and materials are recorded only, never executed. Records, search, export/import, quota and the built-in gallery now cover research notes too.
- First launch now seeds a third board, the Scholar board (after My board, before the gallery): a flip-group markdown card for group-meeting briefs, a submission countdown, calendar, academic navigation links (arXiv, eess.SP, physics.optics, Optica, IEEE Xplore), to-dos, project milestones and a reading list. The countdown ships without a date and the milestone/reading lists ship empty so the seed fabricates nothing; the all-boards-deleted fallback remains My board (D21 unchanged).
- New built-in Countdown widget with a name, date, time, all-day option, time zone and note. Luxon validates IANA zones and daylight-saving boundaries. Invalid zones and nonexistent local times show an error instead of counting; ambiguous times require an explicit UTC offset in minutes. Readings use minute precision, refresh every 15 seconds and stop while paused.
- The widget library panel is now split into three sections by role: examples, installed, and market. Two sources are new: example (authoring samples shipped in packages/widgets-examples for agents) and market (widgets installed by a market plugin, stored under $DSH_HOME/widget-board/market-widgets/). Load order is built-in, mine, market, plugin, examples; with duplicate ids the earlier source wins. widget_catalog can filter by either source. The market section lists the entries of connected market providers and shows a fixed empty state when none is connected.
- The Manuscripts card now keeps a figure and table list, submission rounds and revision items: each revision points at a specific round and records feedback, the change and http/https evidence links, and list rows show figure, round and open-revision counts. Removing a round also removes its revisions; a completed revision without a change or evidence shows as such instead of being filled in. Search covers figure labels and titles, venues and revision feedback, and export/import keeps all three arrays.
- New Group meetings card: meetings by date with a title, brief, discussion feedback, open questions and http/https material links. The list searches and switches between active, archived and trash; the detail edits in place, keeps a draft while you type, keeps your input when saving fails, and offers the latest record on a revision conflict. Records are stored by the host, removing a card keeps them, and trashed records are cleared after thirty days. The settings page gains record backup: export a .dshrecords file, preview the count before importing, and give every imported record a new id while keeping references inside the package and leaving existing records untouched.
- Add an on-demand source editor, independent drafts and a real sandbox preview. Save source as a separate user type while retaining the current card's content and layout; explicitly updating all instances checks expectedHash. Definition, tool and import paths share source protection and directory replacement, preserving binary resource bytes. Preview updates local state only, rejects formal actions, capability calls and notifications, and releases sessions on close or expiry.
- New Action items card: meeting feedback can create an action item that keeps its source; the list switches between active, done, archived and trash, with overdue, no-due and blocked filters inside active; the detail covers status, due date, blocked and done notes, result materials, drafts and revision conflicts, and each row can be completed or reopened in one click. The meeting card can prepare a new outline from the last meeting, reusing open questions and listing unfinished items without copying them into new tasks, and copy the outline as Markdown.
- A set of authoring examples for agents: example-basic (minimal directory), example-props (props and the settings dialog), example-data (data schema and empty state), example-state (setState and pause/resume), example-action (actions and failure reasons), example-size (the box contract), and example-asset (asset references). They live in the library's Examples section; widget_catalog lists them under source "example" with their directory paths, and the widget-authoring skill maps each authoring question to the example that answers it.
- Create local image cards with bounded decoding, static WebP, instance-owned chunked reads and board media backups; older board packages remain readable. Failed widget imports restore through the same directory queue as source saves, preserving concurrently saved versions.
- Adds the Thesis card: chapter progress, existing result sources, experiments still to run and degree milestones on one card. Results keep only the source record id and a missing source shows as missing; milestones and experiment progress are yours to maintain, and the card neither assumes school rules nor judges graduation eligibility. List rows show chapter progress, open experiments and the nearest milestone, with search, archive and trash; records, search, export/import, quota and the built-in gallery now cover theses too.
- New Manuscripts and Research overview cards: manuscripts track the research question, stage and stage history, next step, blockers, target venue and submission date; stages move forward or back with an optional note; meetings, action items and materials can be linked; no completion percentage is shown. The research overview lists recent action items, the latest meetings and active manuscripts on one card: complete an action item in place, expand its source meeting, or quickly record a new action item. Both cards are added from the gallery; the default board is unchanged.
- Widget market: the host service gains registerMarketProvider, where a plugin supplies remote listings and packages through list() and fetch(). Installation goes through POST /library/market/install, which checks size and sha256, unpacks and validates, matches the package id against the listing, verifies the index declarations against the package, then checks source conflicts before writing into the market source directory and recording provenance. Market listing ids carry an author domain (<author>.<name>) while local widgets keep flat ids; a local widget with the same id blocks installation with a visible reason. Provider reads time out after 15 seconds and cap at 256 entries, and failures are confined to the market section.
- Adds the industry-sponsored project card: requirement summary, your own tasks, deliverables with versions, communication conclusions, acceptance milestones and open issues on one card, linked to meetings, action items, manuscripts and materials; the default template keeps no contract amounts, quotes or payment milestones, you maintain the item and milestone statuses, and the card does not judge contract fulfilment. List rows show open tasks, open issues, the nearest milestone and the first deliverable, with search, archive and trash; records, search, export/import, quota and the built-in gallery now cover projects too.
- Add a campus planner with three degree presets, four schools' public links and original patterns, generic and custom schools, personal deadlines, milestones, quick links and local photos/icons. All-day dates and exact times preserve IANA zones; ambiguous DST times require an explicit offset. Management uses the content editor and revision conflict protection, with up to 100 items, 12 links and 64KiB of state per card.
- Adds the Courses card: term with dates, course code, teacher, schedule, study notes, assignments and exams with a late flag, links to meetings, action items and manuscripts, and materials. The list groups by term with dated terms first, and a coming-up section lines up open, dated work across courses; credits and programme rules are not computed, and a late flag is recorded only when you tick it rather than inferred from dates. Records, search, export/import, quota and the built-in gallery now cover courses too.
- A widget market prototype: a format-1 index schema, a plain-HTML browse page and two sample packages under the market/ subpath of GitHub Pages. npm run market repacks from the repository's widget directories and rewrites the index; node scripts/market.mjs --check verifies the index against the packages (sha256, byte count, package id and version, size families, declarations) and runs before both npm run verify and the Pages deployment.
- Campus cards support CSV/ICS exchange with confirmed field mapping and time zones, editable row previews, duplicate decisions and atomic revision-checked imports. Exports filter by item type and status while preserving date semantics and supported calendar extensions.
- Adds the Other tasks card: custom categories, status, due date, notes and materials, ordered by due date with filters for overdue, next seven days and no due date; today counts in both overdue and next seven days, and undated items sort last. Done and cancelled are separate states, and a done errand can be archived. Records, search, export/import, quota and the built-in gallery now cover these errands too.
- Provider access now runs through one handle per provider: the service gains `registerProvider`, whose handle mounts widget directories, data sources, actions, capabilities, the market and native components, and child registrations omit the version and provider name; the older entry points keep accepting version 2 and 3, one provider name has one active handle per side, and the two kinds cannot be mixed. Both the service and the handles report `supportedApiVersions`, `features` and `supports`, with four features answered per side; widget directories, market widgets and native components mounted by the new handle use ids of the form `<author>.<name>`, while local widgets and existing records keep flat ids. `dsh-widget-board/provider` is a new value-only SDK that builds and validates registration arguments. Reads and actions wait 15 seconds, capabilities 1 to 25 seconds, each provider runs 8 calls at a time, and widgets, data sources, actions and capabilities cap at 128, 64, 64 and 64; a full set of slots fails at once instead of queueing. The host records registrations, failures, timeouts and availability per provider and the settings page lists that table. Disabling or unloading a provider withdraws those registrations and grants, keeps its cards as unavailable, and restoring the provider brings them back.
- Campus cards add in-board reminders with 0, 1, 24 or 72-hour advance notice and a due-time node; all-day items notify at 09:00 in their time zone. Checks run every minute, pause offscreen and catch up on resume. Deduplication records must be confirmed saved before a combined notification; persistence failures remain visible and stop the notification round. Completed, cancelled and disabled items do not notify. Separate windows may each notify.
- Widgets can now read capability metadata and fetch a data source on demand: the handshake carries each capability's title, description, argument and result schemas, permission and whether it is available right now, while `widget.capabilities` stays the array of available names; a new `widget-board:data.read` capability reads a source, with the manifest's `source` and `sources` as the whitelist, and the value it returns never rewrites the card. Capability arguments may be omitted entirely: a declared input schema is validated against an empty object, and a schema-less capability still receives `undefined`. Data sources gain an optional `subscribe`: while the card is visible the source keeps pushing, the subscription is dropped when the card leaves the viewport, and a props change unsubscribe-then-resubscribes on the latest card face; pushed data is checked against the widget schema and written through the same path as a read. The built-in running cost and recent token usage cards now use it: running cost samples every 5 seconds while visible and the measure-again button reads on demand, while the token card pushes per session event with a 10 second tick.
- The built-in Diff card now shows real Git changes: a new `widget-board:git.diff` data source reads the local repository's uncommitted changes every 5 seconds while the card is visible, falling back to the most recent commit when the working tree is clean. Which directory it reads is decided by the card's repository path setting; left empty it follows the active session or the first workspace. A directory that is not a repository, a repository without a first commit and a failed Git read all yield an empty change list, and the card shows no changes. Changes are grouped by file: wide boxes put a file list on the left and clicking a file swaps the right side to it, while narrow and regular boxes fold each file into an accordion section with only the first file expanded by default.
- The remaining data and interactive cards now connect to real host data sources and in-card interactions: Timeline binds `widget-board:git, while card resizing now dynamically adapts to the screen and board height (stepping by 2rem above 30rem up to 240rem) and lets cards in any column expand across the full board width.log` to read recent commits from the local repository; List binds `widget-board:sessions.list` to list active sessions and workspaces; Chart and Stat bind `widget-board:usage.chart` and `widget-board:usage.stat` to report 7-day daily call or token trends and period-over-period deltas from session logs; Gauge and Progress bind `widget-board:capacity.items` for live RAM, disk and board state capacity ratios; Table, Key-value and JSON bind `widget-board:providers.table`, `widget-board:runtime.kv` and `widget-board:board.json` for provider health, runtime info and the active board snapshot; Links binds `widget-board:repo.links` to detect the repository remote, opens links in a new tab on click, and lets users add or remove custom bookmarks persisted in card state; Calendar lets users click a day cell to add or clear persisted events in a bottom bar; Markdown binds `widget-board:markdown.doc` to read a repository file or inline content from settings; Image adds three selectable cover presets (glow, grid and aurora) in settings.
- New built-in “Paper feed” widget: subscribe to new arXiv submissions by category, one paper per row with title, authors, submission date and a one-line abstract; clicking a row opens its abs page in a new tab, and the category and count go in the card settings. It uses the host-side `http` data source with `request.format: "atom"`: the host requests an Atom endpoint, parses the XML into a structured object and hands it to the card, with `entry`, `author`, `link` and `category` normalised to arrays. Documents carrying a `DOCTYPE` are refused and the root element must be an Atom `feed` in the Atom namespace; cards that leave `format` out still read JSON, and the cache keeps the two formats apart. Waiting, an empty category and a failed read draw three different states, so a failure never reads as “no new submissions”. A fresh install places it on the fourth row of the Scholar board, spanning all three columns.
- All nine record cards now share one relation picker: search by title, filter by kind, select and remove links, mark archived and trashed sources separately, and keep links with a visible retry when reading fails. A new `widget-board:records.open` capability and an in-board record detail overlay show outgoing links and incoming references, navigate back step by step and restore scroll and unsaved form input; the target record does not need a card. Queries accept `offset` and `nextOffset` for paged reads and `references` for incoming links computed from forward links without double writes; chores can link records too, and the runtime exposes `widget.createRecordRelations` to user widgets.
- Adds the Research topics card: keep the research question, goal, hypothesis, current judgement and next step together, track question entries as open, investigating or resolved, and create an action from any question. Repeated conversion clicks create one action, and the action keeps the topic and entry as its source; closing a question and completing an action are recorded separately, and a done action never resolves a question by itself. Topics link to all ten record kinds and materials, the detail aggregates outgoing links and incoming references, the list searches, archives and trashes, and the detail supports drafts and revision conflicts. Records, search, export/import, quota and the built-in gallery now cover topics too.
- Adds the Runs card and an eleventh record kind, run: record a run against a research plan with status, code repository and commit, datasets with splits and versions, checkpoints, actual config, environment, seeds, evaluation set, start and end times, observed metrics, artifacts and failure reason. Each result is either a single run or an aggregate; an aggregate can cite source runs together with method, sample size and dispersion, and a manual aggregate is marked explicitly when no run can be cited; single and aggregate scopes are stored separately, and seeds are never invented. Research notes gain purpose, hypothesis and steps, list runs that use them as the plan, and can create a planned run in one click; duplicating a plan copies no results, status, times or artifacts. Records, search, export/import, quota, the relation picker and the built-in gallery now cover runs too.
- Adds experiment templates: research and run records can apply built-in signal-processing, optical-detection and speech-recognition templates, and users can create, edit and delete their own. A template lists fields as input, config or metric with units and when-to-fill hints; applying it writes parameters, config, metrics, seeds, evaluation set and environment by role, replaces same-name entries and skips empty values. Plans and runs store the template version and values captured at apply time, so renaming, editing or deleting a template never changes older records. Personal templates are the twelfth record kind, template, reusing storage, quota, drafts, archive and trash, export/import and backup; templates take part in no relations and execute nothing. Records, search, export/import and the built-in gallery now cover templates too.
- Adds a run comparison view and conclusion evidence. Run comparison takes two to eight runs marked baseline, ablation or other and lines them up on data splits, environment and preprocessing, configuration and budget, checkpoints, seeds, evaluation sets, code source and statistical method, marking differences and unknowns separately. A delta in the chosen direction is shown only after the user confirms the protocol, values and units match; units are never converted, multi-seed means are not treated as single values, zero baselines get no relative change, and nothing is ranked. Research conclusions now carry a basis, an applicable scope and evidence: each evidence item cites a record kind, id and the revision captured at citation, optionally an entry, a material and a basis summary; when the source has changed the detail shows "source updated" while the frozen revision stays, and missing, archived and trashed sources are marked separately. Manuscript figures can reference their runs, record data materials, name the plot repository and commit, and add a conclusion note; figure labels keep their original form and are never renumbered by sorting. The record contract, reverse references, search, export/import and the built-in gallery all cover the new fields and card.
- Deepens literature identifiers, reading entries and subscription deduplication. Literature records now carry DOI, arXiv main id and version, a preprint/published/other format, version links and reading entries; each reading entry keeps a stable id, the sections or pages actually read, notes, understanding, questions, items to reproduce and a date, and a question can become an action that returns to the same item when converted again. The literature card edits these fields and records reading positions one by one; the stage stays user-maintained, so reading a few sections never marks the whole paper understood. The paper feed saves a subscription name, query, source and category; an empty query falls back to cat:<category>, the host expands placeholders inside prop defaults one more round, and old cards that only stored a category keep working. Adding to the board checks DOI first, then the arXiv main id, then the source address ignoring its version, with similar titles only offered as candidates; a match opens a field-by-field preview where the user keeps the existing record, fills its missing fields, links the two as versions or adds anyway, and a shared title never deletes a record outright. Add all writes one row at a time, leaves rows that need a choice to the user and puts the failure reason on the row's button. The record spec, search, export/import and the built-in gallery all cover the new fields.
- The literature card gains DOI lookup, read-only Zotero import and local material references. DOI lookup is a host capability, literature.doi: it normalizes the DOI, asks Crossref for candidate metadata, caches by normalized DOI for ten minutes and lets a manual refresh skip the cache; 429 passes Retry-After through while 404, request failures and malformed input are reported separately, and a contact email only joins the query when the card settings hold a valid one, never taken from identity or machine config. Candidates fill fields one by one; existing values need an explicit replace, and notes, questions, reading entries and materials are left alone. Zotero is literature.zotero, connecting only to 127.0.0.1:23119, off by default and enabled by hand in card settings; libraries, collections and items are read and previewed, with offline, 403, timeout and no-match reported separately. Import fills only empty fields and records the provider, library, item key, API version and fetch time in the literature record's external list, keeping external versions apart from the local revision. Material references now distinguish web links from local paths and carry a purpose, device label, material version and checked date; a local path is stored as text only, can be copied in the UI, and is never passed to widget.open, executed or used to scan the disk. materials.device reports the platform only, never the hostname or user name, and device labels are named by the user; opening on another device flags the path as not local. Export and import still carry references and path text only, and the import preview counts local paths. The record spec, search, templates and the built-in gallery cover the new fields. The widget manifest therefore gains an optional styles list, so styles can be split across files and appended after style.css in order.

### Improvements

- A session agent no longer receives a system prompt section injected by the plugin: the board's existence and its usage boundaries live in the widget-authoring skill description, and other tasks are told nothing about a board. The description states when the board is in scope (the user names the board, a card, or a widget, or the card being changed is already on the board), that the board belongs to the user (no cards added, removed, or reordered, no props or data source changes and no data pushes without a request, and every change is read back before and after), and that a request with a missing object gets the cheapest state evidence first. The tool list lives only in the skill, which states the seven tools and that widget_place covers both placing and editing; it also notes that removing one side of a flip group removes both, that a rebound data source is read once, and how to declare a refresh policy.
- Unify host fonts, body hierarchy and spacing across cards and editors. Ordinary text keeps its size as the box grows, and compact boxes share padding and heading levels. Add a shared visual contract and real-sandbox typography checks while retaining specialized clock, countdown and chart proportions.
- Boards are managed right on their tabs: each tab gains a more button that appears on hover or keyboard focus, and right-clicking the tab opens the same menu. Rename or delete the board from there without switching to it; closing the menu returns focus to the button that opened it. The rename dialog is prefilled with the current name, reports an empty name in place, caps it at 80 characters (one rule shared by the UI and the host), never submits the Enter that confirms an IME composition, and keeps what you typed when saving fails. The delete confirmation names the board, its cells and its cards, says so when it is the last board, and leaves the host to decide which board shows afterwards.
- The handshake now tells a widget which of its declared capabilities are actually available: the init message carries capabilities (declared in the manifest and resolvable in the host), exposed as widget.capabilities in the runtime. The activity card filters by it and no longer sends a call bound to fail before falling back.

### Bug Fixes

- Restore spacing tokens in the card composer and content editor so forms, templates and previews retain their padding and gaps; use the host font and consistent body line height for inputs.
- After a card's settings are saved, “Saved” is now announced to screen readers through a status region; the visual feedback and its position are unchanged.
- A theme switch no longer takes a viewport snapshot with every card in it, so the switch itself is lighter; the new palette reaches each card when the circle covers it, the card that started the switch changes at once, cards outside the circle keep the old palette, and the rest land as the transition ends, so no card changes before the circle arrives. A skipped transition, a page left for another tab, or a host that never lets the transition start now all have their mark, suspension and held tokens taken back.
- When the weather card fails to read, it keeps the last data and the status line shows the failure reason or a stale warning, with a retry in place; the retry goes through the host's existing read-and-write path and updates the card and its last-success time. A first read failure now shows the reason and a retry instead of only “Weather unavailable”. Local acceptance uses the widget's sample through the normal data entry instead of waiting for Open-Meteo; the online check runs separately.
- Board management restores action focus and uses shared motion timing. Aligned dragging within the same cell preserves order, and narrow vertical resizing retains the wanted width. Widgets acknowledge initialization through the existing port so zero-height documents do not reload. Optional capability calls check provider availability while host authorization remains mandatory. Short usage and fortune previews retain their primary content. Market installs serialize conflict checks and restore directories and provenance on failure, preserving malformed provenance files. Board backups restore market widgets into fresh homes with their original hashes and read-only source. Installed market widgets remain available to add without a provider. Disconnecting after a complete request aborts provider calls, and cancelled reads do not write back to the board.
- Campus cards retain the default pattern and unavailable-image message when media is missing. Ordinary item state updates no longer clear an active media error. Save status takes priority and the media message returns when saving finishes.
- The static demo replaces the host-dependent heatmap with a year-progress card in the same box, validates visibility reports, and returns empty request logs for existing cards, avoiding build failures and missing-route errors.
- Wait for component document parsing to finish before announcing runtime readiness, so scripts receive their initial state, data and size even when HTML arrives in separate chunks. Saved Pomodoro sessions now resume reliably after reloading.
- Allow widget_place to unbind a data source with an empty string, preserving existing card data and keeping the card unbound across restarts. Run CI on pushes to both main and master.
- Consume successful responses after client state writes, data pushes, actions, grants and revocations to release request resources, with a real-host regression. Pin the form-label test document language so Chinese assertions also work on English CI runners. Read a complete first notification in the SSE smoke check, supporting coalesced and split network chunks.
- The README install command now carries --profile, since dsh plugin add without a profile fails on the missing required option; the demo link points at this repository's live page.

### Chores

- Add a release pipeline that packages the plugin into a draft GitHub Release whenever a completed plan task lands on main. Publishing remains a manual maintainer decision, with minor bumps for small improvements and major bumps for large updates.
- Forked from Nwflower/dsh-widget-board (MIT) as the independent plugin dsh-scholar-board: package name, workspace scope, profile row, CSS class names and semantic attributes renamed; install via dsh plugin add github:Study0915/dsh-scholar-board. Upstream copyright and license notices are kept intact, and the third-party inventory adds Ajv, schemastery, semver and React, pins the vendored lunar-javascript to its version, and lists the transitive packages that ship with sharp and schemastery.
- The README is reorganised into a feature table, how records work, board capabilities and install entries; widget authoring details moved to docs/widgets.md.
- package.json declares its repository and homepage; a root screenshots.json lists the same screenshots used by the README for storefront display.

## [0.1.6] - 2026-10-26

[中文](#cn-0.1.6) | [English](#en-0.1.6)

<h3 id="cn-0.1.6">新增功能</h3>

- 新增内置组件「开关灯」：一盏台灯，按底座上的开关在日间与夜间之间切换，窗外的太阳、月亮、星点与灯下的光束一起变化。切换经通用的 dsh.theme 能力完成；浏览器半边把整页的新配色从灯下的一点以圆点展开，旧画面留在圆外，卡片里的波纹与整页圆点共用按下点，并且等新配色落到卡片时才一起开始；圆心与半径用百分比写，1.5 倍像素密度的桌面上也不会偏向左上角。旧快照拍完后暂停其它卡片的逐帧绘制，转场结束分批恢复，按下的一刻其它卡片不会被提前停住；浏览器不支持 View Transitions 或系统要求减弱动效时退回直接切换。宿主半边也能读改写主题偏好，作为兜底。
- 天气卡新增六座城市街景：北京国贸 CBD（中国尊、国贸三期）、上海陆家嘴（东方明珠、三件套、江面）、纽约曼哈顿、东京涩谷、伦敦金融城与赛博霓虹峡谷；每座城有媒体立面、动画广告屏、霓虹招牌、人流与车流，按城市自动出现，也能在设置里直接指定。
- 六座城市的街景不再用同一条街道模板：北京改成楼顶俯瞰 CBD、上海改在外滩隔江看陆家嘴、纽约改成低机位仰视一线天、东京改成路口斜上方俯看斑马线与人潮、伦敦改成河上船看塔桥、赛博霓虹改成驾驶位车景；每座城都带自己的镜头轨道（横移、仰视、环绕、随船起伏、随车前进）。
- 新增会话用量能力：看板自己读本机的会话日志，折出每天的四类 token 分桶与按小时的结算次数，结果按日志的大小与修改时间缓存在看板自己的目录里；组件用它就不必依赖别的插件。
- 天气卡按城市换景：北京一线是古建塔殿、苏杭是水墨山峦与庭院，设置里还能指定景观与动画方式（漂移、静止、轮播）；文字尺寸改为按卡片宽高比例缩放，大卡片不再被 px 上限卡住。
- 新增内置数据源 widget-board:session.usage 与内置的「最近 Token 用量」卡片：插件启动之后订阅会话事件，按所选会话、本地当天与全部三个窗口给出带用量调用的 token 合计、最近一次与最近 30 个点，读数里只出现会话 id 的前 8 位；同时卡片离开视口后暂停刷新，回到视口时补读一次数据。

### 体验优化

- 组件库从浮在下方菜单上的小窗改成从底部上拉的整窗，铺满看板这一栏；打开与关闭用 Panel reveal 过渡（上移 100px、2px 交叉虚化，打开 400ms、关闭 350ms），开始拖动组件时面板先收起，落点直接露出来。
- 天气卡换成 Three.js 搭的立体窗景：三层楼群与窗灯、湿路面上的车流、雨雪与雷电、塔顶航空灯与扫过的探照灯，镜头缓慢推拉并跟随指针；新增精选库 three，只有声明 libs 的组件才内联它。
- 「活动」卡片改成一张用量图：上排一个已经消耗的 Token 总量，下面按卡片的实际宽高铺满用量格子。格子边长、列数与行数都由盒子算出来，格子总数跟着记录长度走并封顶 364 格，悬停读出当天用量；装了 dsh-claude-style 时先读它折好的那份，没装就用看板自己的汇总。
- 卡片设置里的城市字段改成可检索的选择器：边输入边列出候选（中文名、英文名、地区），点一条就把城市名、双语地名与坐标一次填好，选中后显示已解析的坐标并能「换一座」。
- 七个工具改为启动时一次全部注册，不再由 widget_catalog 的 expose 逐个放出来：工具表在会话中途变化会让宿主那条线路的前缀缓存整段失效（Kimi 线路上实测一次就是 62 万 token 的重算），所以 expose 保留为记账参数、不再改变模型能调用什么。
- 内置组件按盒子重排：宽而矮的卡片改成横排（标题在左、内容在右或按列铺开），窄而高的卡片在竖直方向铺开，正方与常规仍是上下结构；大字读数按宽高一起收，长条里不再出现左边一小块、右边一大片空白。月历在矮卡片里改画一整周；组件套件新增 `.t-data--split`，数据卡骨架的内边距与标题字号也按档位收一档。
- 天气卡恢复为低开销的 Canvas 窗景，并在这一版上重做界面：窗外加入黎明、黄金时刻、暮色与夜幕的二维天光，太阳/月亮位置、云的颜色与地平线暖光随当地时刻和日出日落变化；卡片头部加了阶段标记与地点光点，天气图标改成磨砂圆章，天气与高低温并成一行，底部预报改成带背景模糊的薄底舱；玻璃上的雨雪、水珠与城市灯火保留，像素比上限降到 1.5，浅色/深色按宿主令牌判断。
- 「最近 Token 用量」卡片的 today 与 all 两个窗口开始合并插件启动之前的历史：注册时先读一次 dsh-usage 的用量总览，再建立实时订阅，两段来源不重复计数；session 窗口仍只用实时数字。插件可能在宿主绑上端口之前启动，那一次读会失败，所以这两个窗口最多再补读两次（含首次共三次尝试，成功或形状不合格即停）；补上时实时起点移到读完之后、这之间的实时累计整份清空，两段仍然不重复。没装 dsh-usage 时，这个地址上的 401 与 404 一样按未安装记——它自己的总览对回环请求放行，装上之后不会有 401，未装时先答话的是宿主的兜底鉴权。读不到或答出来的形状不合格时，卡片保留实时数据，并在读数里写明历史这一路的状态。

### 问题修复

- 宿主存得下的数据现在送得进组件：父页面发给组件的消息改用单独的 320 KiB 上限（原先与组件发出的消息共用 64 KiB），大快照的 data、state 与 init 不再在桥上被丢弃。
- 删除所有看板后补上的不再是空白的「未命名看板」，而是首次启动的默认看板「我的看板」：卡片与布局都回到默认。
- 放一张绑着需授权数据源的卡不再报错：卡片照加、数据留空，在卡片上给出「允许」之后再读就有数据；界面上加卡失败与卡片凭空出现的矛盾组合消失。
- 设置弹窗画出来的凭据现在都存得进去：能力提供方声明的凭据与组件自己声明的在读写两侧按同一份清单核对，填了值不再被「组件没有声明这个凭据」拒绝。
- 页面不再被旧快照盖掉刚收到的改动：快照带上变更通知的修订号，重取与写入答复换上快照之后，把比它新的事件按修订号重放一遍，状态与布局不再短暂回退。
- widget_define 的自检在真实会话里量得出结果了：检查改经端口送进组件运行时（原先直接跨源读沙箱帧的窗口，必然失败），自检画廊也把组件的双语文案递进去，不再整页显示成 key。
- 变更通知的心跳更稳：单个观众断线不再打断心跳，看板功能关掉再打开之后新连接的心跳也会重新起起来，长时间没有消息的连接不再被反向代理掐掉。
- 界面交互的一批修复：从组件库拖出浏览器窗口松手不再让拖放层卡死、回窗点击也不再误加卡片（Escape 可取消）；设置里的数字框可以正常输入小数与科学计数法；在「关于」页做授权不再清空「配置」页的未保存草稿；布局提交期间加卡与刷新不再与它打架；组件库预览里的动作与能力调用不再发到宿主；关页前的最后一次状态保存改用 keepalive，更可靠；导入同名不同内容的组件时可以选「覆盖安装」。
- 宿主侧持久化与拆除的一批修复：版本库与组件目录改用先写临时再换名的原子写法，崩溃不再留下半份文件；定时刷新的一批读取里一张卡被移除不再让整批失败；授权表里不合格的记录改为当场报错，不再被下次写入静默抹掉；widget_place 给出部分布局不再产出无效坐标，点名不存在的数据源先拒绝再动看板；卡片移除时它的请求日志一并回收；插件拆除时目录来源、授权与热更新订阅收干净；并发删除同一组回到 404。

### 安全

- 导入安全加固：看板包里内嵌的组件文件按组件包同一组上限校验（路径不越出目录、扩展名白名单、文件数与大小），解压在解包前按声明的大小逐项拦截，内嵌的 manifest 与哈希同落盘内容核对不上就整包拒绝。
- 会话工具读数据源补上授权闸门：widget_place 与 widget_show 的读取改走界面手动读的同一条路径，需要授权的数据源在没有人的允许之前不再被工具直接读取。

<h3 id="en-0.1.6">New Features</h3>

- New built-in widget, Light switch: a desk lamp whose base switch flips the room between day and night, moving the sun, moon, stars and the light beam together. The switch goes through the generic dsh.theme capability; the browser half reveals the new palette across the whole page as a circle growing from the lamp, with the old picture left outside it. The card's ripple shares the press point and starts with the page circle once the new tokens reach the card; the circle's center and radius are percentages, so a 1.5x display no longer pulls it toward the top-left. Other cards are suspended only after the old snapshot is taken and resumed in batches, so the press never freezes them early; when View Transitions are unavailable or reduced motion is requested it switches directly, and the host half can read and write the theme preference as a fallback.
- Six new city-scape scenes for the weather card: Beijing CBD with the CITIC Tower, Shanghai Lujiazui with the Pearl Tower and the Bund, Manhattan, Shibuya, the City of London, and a cyberpunk neon canyon; each has animated media facades, billboard screens, neon signs, pedestrians and traffic, picked by city or chosen in settings.
- The six city scenes no longer share one street template: Beijing is a rooftop view over the CBD, Shanghai looks across the river from the Bund, New York is a low upward view through a canyon, Tokyo looks down on the scramble crossing, London rides a boat toward Tower Bridge, and the cyberpunk scene is a driver's-seat view; each scene brings its own camera track.
- Add the session-usage capability: the board reads this machine's session logs itself, folds them into four token buckets per day and settlements per hour, and caches the result by each log's size and modification time in its own directory, so a widget no longer depends on another plugin for these figures.
- The weather card now matches the city: historic towers and halls for Beijing, ink-wash mountains or a walled courtyard for Jiangnan cities, with settings for the scene and motion (drift, still, rotate); text now scales with the card instead of hitting a fixed pixel cap.
- Add the built-in widget-board:session.usage data source and the built-in recent-token-usage card: from the moment the plugin starts it subscribes to session events and reports token totals for the selected session, the local day and everything since start, plus the latest call and the last 30 points, with only the first 8 characters of a session id in the reading. Cards also stop refreshing while they are out of view and read once when they come back.

### Improvements

- The widget library is now a full-height panel that rises from the bottom of the board pane instead of a small window above the dock; opening and closing use the Panel reveal transition (100px rise, 2px cross-blur, 400ms in and 350ms out), and a drag dismisses the panel first so the drop target is visible.
- The weather card now renders a Three.js cityscape: three depth bands of towers with lit windows, traffic on wet asphalt, rain, snow and lightning, rooftop beacons and sweeping searchlights, with a camera that drifts and follows the pointer; a new curated library, three, is inlined only into widgets that declare it.
- The Activity card becomes a usage chart: the tokens spent so far, then a grid of daily usage that fits the card&#39;s own width and height. Cell size, columns and rows all follow the box; the number of cells follows how long the record actually is, capped at 364, and each day reads out on hover. It reads dsh-claude-style&#39;s fold when that plugin is installed and the board&#39;s own otherwise.
- The city field in card settings is now a searchable picker: typing lists suggestions (Chinese name, English name, region), picking one fills the city name, both names and the coordinates, and the chosen place shows its coordinates with a Change button.
- All seven tools are now registered at startup instead of being revealed one by one through widget_catalog's expose: a tool list that changes mid-session invalidates the whole prompt prefix cache on the host route (measured once at 620k tokens on the Kimi line), so expose stays as bookkeeping and no longer changes what the model can call.
- Built-in widgets are laid out per box: wide-and-short cards read horizontally (title left, content right or in columns), narrow-and-tall cards distribute vertically, square and regular cards keep the stacked flow; large readouts scale with width and height, so a wide strip no longer leaves a small cluster on the left and empty space everywhere else. The calendar draws a single week in short cards; the suite gains `.t-data--split`, and the data-card skeleton tightens its padding and title size per box class.
- The weather card returns to the lightweight canvas window scene, with a refined interface on top: the view now has two-dimensional dawn, golden hour, dusk and night light, with the sun/moon position, cloud colors and horizon glow following local time and sunrise/sunset; the header gains a phase marker and location dot, the weather icon becomes a frosted medallion, condition and high/low share one row, and the forecast becomes a softly blurred dock. Rain, snow, glass drops and city lamps remain, pixel ratio is capped at 1.5, and light/dark follows the host tokens.
- The recent-token-usage card's today and all windows now merge the usage recorded before the plugin started: the board reads dsh-usage's overview once, then opens the live subscription, so the two sources never count the same stretch twice, while the session window stays live-only. The plugin can start before the host has bound its port and that first read then fails, so these two windows retry at most twice more (three attempts in total, stopping as soon as the history is available or its shape is unusable); a successful retry moves the live starting point to the moment it finishes and clears the live ledger recorded in between, so the two stretches still never overlap. Without dsh-usage installed, a 401 on that address counts as not installed just like a 404, because its own overview lets loopback requests through and never answers 401 once it is there, while the host's fallback authorization answers first when it is not. When the history cannot be read or answers in a shape the board cannot use, the card keeps its live figures and states the history source's condition in the reading.

### Bug Fixes

- Data the host accepts can now reach the widget: messages from the parent page to a widget use their own 320 KiB limit (previously shared the 64 KiB cap with widget-originated messages), so large data snapshots, states, and init payloads are no longer dropped at the bridge.
- Deleting every board now leaves the default "My board" from the first launch instead of a blank "Untitled board", with its cards and layout restored.
- Adding a card bound to a source that needs authorization no longer fails: the card is added with empty data, and after the user allows it on the card the data arrives; the confusing mix of an error toast and a card that appeared anyway is gone.
- Every credential shown in the card settings dialog can now be saved: credentials declared by capability providers and by the widget itself are checked against the same list on both the read and the write side, so filling one in no longer fails with "the widget does not declare this credential".
- Pages no longer lose freshly received changes to an older snapshot: snapshots now carry the change-notification revision, and events newer than the snapshot are replayed by revision after it is adopted, so state and layout no longer briefly revert.
- The widget_define self-check now produces results in a real session: the inspection travels over the message port into the widget runtime (it previously read the sandboxed frame's window cross-origin, which always failed), and the gallery passes the widget's localized text so labels no longer render as raw keys.
- Change notifications keep a steadier heartbeat: one broken viewer no longer interrupts the beat, and connections opened after the board was toggled off and back on get their heartbeat restarted, so idle connections are no longer cut by reverse proxies.
- A batch of UI fixes: releasing a library drag outside the browser window no longer leaves the drag layer stuck and a stray click no longer drops a card (Escape cancels); number fields accept decimals and scientific notation; granting on the About tab no longer wipes unsaved drafts on the Config tab; adding cards and refreshing no longer race an in-flight layout submit; actions and capability calls from library previews no longer reach the host; the final state save before page close uses keepalive; and importing a same-id widget with different content now offers a replace option.
- A batch of host-side persistence and teardown fixes: the version store and widget directories use write-temp-then-swap atomic writes so a crash no longer leaves half-written files; one removed card no longer fails a whole scheduled refresh batch; malformed grant records now fail loudly instead of being silently erased on the next write; widget_place no longer produces invalid coordinates from a partial layout and rejects unknown data sources before touching the board; a removed card's request log is reclaimed; plugin teardown removes its directories, grants, and hot-update subscription; and concurrent removal of the same group now returns 404.

### Security

- Hardened imports: widget files embedded in board packages now pass the same checks as widget packages (paths stay inside the directory, extension whitelist, file count and size limits), decompression is rejected per entry by declared size before unpacking, and an embedded manifest or hash that disagrees with the embedded files rejects the whole package.
- Session tools now pass the authorization gate when reading data sources: widget_place and widget_show reuse the same path as manual reads from the UI, so sources that require permission are no longer read by tools without a human grant.

## [0.1.5] - 2026-10-23

[中文](#cn-0.1.5) | [English](#en-0.1.5)

<h3 id="cn-0.1.5">新增功能</h3>

- 新增内置组件「今日宜休」：按卡片设置里的 GitHub 令牌认账号，列出这个账号名下还开着的 issue，带仓库、编号、标签与开了几天；点一行就在新标签页里打开那一条。组件自己不能导航，跳转交给宿主页面完成。
- 看板多出第二种排列：整齐行列。卡片按保存的顺序逐行铺开，同一排的卡片等高，行列间距一致；期望的跨列数与高度存在看板上，像素坐标每次按当前窗口宽度与根字号现算，窗口变宽变窄都不用重新摆。看板数据格式升到版本 3，旧看板读出来仍是自由位置，新建的看板默认用整齐行列。下方菜单多一枚「排列模式」：一键在两种排法之间切换，第一次切到整齐时把屏幕上的阅读顺序存下来，再切回去还是那份自由位置。整齐模式里拖动是调整顺序，缩放横向改自己的跨列数、纵向把整行抬到同一档；卡片与组卡的增删会同步维护顺序。布局与排列共用一套修订号并发规则，两个窗口同时改时后到的提交收到 409 与当前快照。
- 新增内置组件「运行成本」：左边是宿主进程的常驻内存，右边是一块机器体检面板——堆与外部内存、系统内存、CPU 核数与负载、看板数据所在卷的磁盘余量、系统版本，外加卡片数、状态序列化总量、文档体积与组件库规模，最近 60 次采样画成折线。面板上的「再测一次」由宿主经同一条读取路径重读一次。数据源 `widget-board:system.metrics` 只读宿主自己的内存、机器读数与工作区，没有观众时不采样；卡片离开视口或页面隐藏时停止绘制与状态写入。矮盒子里保留四行带条形图的读数，堆、系统内存、CPU 与磁盘始终看得到。
- 组件可以把链接交给宿主打开：`widget.open(url)` 发一条桥消息，由宿主页面在新标签页里开出这一页，协议只限 http 与 https。沙箱仍然不给导航与弹窗，组件拿到的只是「请宿主开一个网页」这一件事；会话里内联显示的卡片同样可用。
- 天气卡改成按城市名取天气：设置里写「杭州」或「Hangzhou」，保存时由设置界面解析成经纬度与双语地名，卡片按它取 Open-Meteo 的五天预报；旁边新增「定位」，先问浏览器位置，拿不到时按网络出口确定城市。城市名、地名与坐标由同一份配置一起写进卡片，城市名与坐标不会再各说各的。组件的 props schema 新增两个可选的 `format`：`city` 是一个可以定位的城市名，`fills` 指明解析出的地名与坐标写到哪几个字段；`hidden` 的字段不出控件，留给这类派生值。

### 体验优化

- 月历重做：日期格第二行写农历，按「节气 → 节日 → 初一写月名 → 农历日」取一条，节气与节日各有颜色；日期格的字按格子的实际宽高算出来，一到四列、六到三十行的盒子各有自己的排版，宽盒子里日程写成条目，很矮的盒子只留网格；卡片没有数据时不编样例日程，格子里不会冒出假的安排。新增内置组件「今日运势」：分数只由当天的黄道黑道、建除十二值星、星宿吉凶与宜忌条数加权，同一天永远同一个数，另排日期、农历、节气、建除、星宿、值神与当天的宜忌。组件组换成「日历组」：正面月历、背面今日运势，共用一个盒子，右上角的翻面按钮换面；换面不再接管指针，月历自己的翻月按钮因此点得动。组件格式新增 `scripts`，随组件发布的第三方库放在 `vendor/` 下。
- 设置页的看板列表可以移除全部看板：移除最后一块时宿主补一块空的「未命名看板」并选中它，看板页始终有一块可以显示。
- 天气卡改成「窗外是一幅画，卡片是它前面的一层玻璃」。晴天与多云是一幅清朗的窗景：蓝天、太阳或月亮、一朵朵有体积的积云——云面沿受光方向从亮到暗，鼓出来的地方有高光，上缘一道受光的亮边，日月从云后透出一圈光；云飘在城市后面，画面不闪。夜里换成月亮与满天星，晴朗的夜空里月亮不会被云盖住。阴天从多云里分出来，有了自己的天空。下雨下雪时，水珠落在玻璃上长大、顺着玻璃滑下并留下水痕，每颗大水珠真折射出它身后的世界；水珠会一直补足，长时间开着也不会滚空。雷暴另有闪电，两三秒一次，一亮一暗再补一下。组件格式新增 `scripts`：组件可以把逻辑按职责拆成目录里的多份脚本。
- 卡片设置弹窗改成三节：配置、日志、关于。配置一节是一张两列的表，字段按组件自己声明的类型出输入框、数字、开关或下拉，组件声明的凭据与它们排在一起，值由宿主保存、界面只显示状态。日志一节列出这张卡对外的每一次请求（方法、主机与路径、状态与耗时）。内置组件去掉了「标题」「眉题」这类只换一行字的占位字段，剩下的字段补上了中英文名字。
- 「今日宜休」按 GitHub 工作台那种排法重画：一行三段——左边状态点，中间标题加副行（仓库、编号、谁开的、标签、回复数），右边一列写「更新」与其下的时刻；标签用 GitHub 自带的颜色，列表上方多一行开放数。能力回的结果随之加上「最后更新时刻」「作者」与带颜色的标签。
- 天气卡在大盒子里把城市、温度与天气文字一起放大：字号按卡片的实际宽高计算，温度再按高度收住，城市最大 40px、温度最大 200px，天气文字与高低温、预报栏跟着变大；城市、温度与天气各自压一层更厚的投影与上下柔光，浅色与深色下都更容易读。窄盒子把天气与高低温排成可以折行的一行，矮盒子收掉预报栏与日期，只留城市、天气、温度与高低温。

### 问题修复

- 组件库浮窗不再被别的插件给所有对话窗定的尺寸框住：它不再声明 `dialog` 这个角色，高度上限仍按与下方菜单的间距算，题头与关闭钮不会再被推到窗口上缘之外。
- 月历与翻页时钟在矮盒子里不再被截断：盒子落到 6rem 高时，月历收掉导航按钮与星期行、把日期数字收小，翻页时钟的字号下界跟着盒子高度收小。尺寸矩阵的纵向截断判据下全部组件通过。DSH 余额卡的读数改成始终保留两位小数、十亿起只留整数并标近似号，窄盒子放不下时依次收货币代码、收紧一档、折行；卡片多一个可选的标签（kicker）。

### 其他变更

- README 的状态一节写明 npm 上的版本为 0.1.5。

<h3 id="en-0.1.5">New Features</h3>

- New built-in widget "Rest today": uses the GitHub token from the card settings to find the account and lists the open issues on its repositories, with repository, number, labels and age; clicking a row opens it in a new tab. Widgets cannot navigate themselves, so the host page opens the link.
- The board gains a second arrangement: aligned rows. Cards flow row by row in a saved order; cards in the same row share one height and the row/column gaps match. Only the wanted column span and height tier are stored — pixel positions derive from the current window width and root font size, so resizing never asks you to re-arrange. The board format moves to version 3: existing boards stay free-positioned, new boards start aligned. The dock menu gains an arrangement toggle; switching to aligned captures the on-screen reading order once, and switching back restores the saved free positions. In aligned mode dragging reorders cards, horizontal resize changes the card's own span, vertical resize lifts the whole row one tier; adding or removing cards keeps the order intact. Layout and arrangement share one revision-based concurrency rule: a late submission from another window gets a 409 with the current snapshot.
- New built-in widget "Running cost": the host process's resident memory on the left and a machine check panel on the right — heap and external memory, system memory, CPU cores and load, free space on the volume holding board data, and the OS version, plus card count, serialized state size, document weight and library size, with the last 60 samples drawn as a sparkline. The panel's "Measure again" button asks the host to reread through the same path. The `widget-board:system.metrics` source reads only the host's own memory, machine readings and workspace; it samples nothing without an audience and stops drawing and writing state when the card leaves the viewport or the page is hidden. Short boxes keep four rows with bars, so heap, system memory, CPU and disk stay visible.
- Widgets can hand a link to the host: `widget.open(url)` sends one bridge message and the host page opens it in a new tab, limited to http and https. The sandbox still grants no navigation or popups — a widget only gets to ask the host to open a page, and inline cards in a session can do it too.
- The weather card now takes a city name: type “杭州” or “Hangzhou” in the settings, and the dialog resolves it into coordinates and a bilingual place name that the card uses for the five-day Open-Meteo forecast; a new Locate button asks the browser first and falls back to the city of this network. The name, place and coordinates are written together, so the city shown and the weather fetched no longer disagree. The widget props schema gained two optional formats: `city` marks a locatable city name, with `fills` naming the props that receive the resolved place and coordinates; `hidden` fields get no control and are left for those derived values.

### Improvements

- The month calendar is redone: the second line of every day carries the lunar date, picked as solar term, then festival, then the month name on the first day, then the lunar day, with terms and festivals coloured; the type in a day cell is derived from the cell's measured width and height, so one to four columns and six to thirty rem boxes each get their own layout, a wide box writes plans out as bars and a very short box keeps the grid alone, and a card without data invents no sample plans, so no fake entries appear in the cells. New built-in widget "Today's fortune": the score is weighted only by the day's auspicious or inauspicious deity, the twelve duty officers, the mansion's luck and the length of the almanac lists, so the same day always scores the same, beside the date, lunar date, solar terms, duty officer, mansion, deity and the day's do and avoid lists. The default group is now the calendar group: a month calendar on the front and today's fortune on the back sharing one box, flipped by the button in the top right corner; flipping no longer takes the pointer, so the calendar's own month buttons stay clickable. The widget format gained `scripts`, and a third-party library shipped with a widget lives under `vendor/`.
- The board list in settings can now remove every board: removing the last one leaves a fresh empty "Untitled board" selected, so the board page always has one to show.
- The weather card is now a view outside a window with the card as the glass in front of it. Clear and cloudy days are a crisp window view: blue sky, a sun or moon, and cumulus clouds with real volume — each cloud shades from lit to shadowed along the light direction, its bumps catch highlights, its upper edge carries a lit rim, and the sun or moon bleeds a glow through it. The clouds drift behind the city and nothing strobes. At night the moon and stars take over, and a clear night leaves the moon unobstructed. Overcast is its own sky rather than a shade of cloudy. In rain and snow, droplets land on the glass, grow, slide down leaving wet trails, and the large ones genuinely refract the world behind them; the glass keeps replenishing its droplets, so it never runs dry however long the card stays open. A thunderstorm adds lightning every two or three seconds, a bright strike with a second, fainter pulse. The widget format gained `scripts`, so a widget can split its logic into several files by responsibility.
- The card settings dialog now has three sections: configuration, log and about. Configuration is a two-column table — each field gets a text input, number input, switch or dropdown according to the type the widget declares, and the widget's credentials sit in the same table, stored by the host with only their status on screen. The log section lists every request the card makes, with method, host and path, status and time. Built-in widgets dropped the placeholder title/kicker fields, and the remaining fields gained labels.
- The Rest today card is redrawn after the GitHub workbench layout: each row has a state dot on the left, the title plus a sub line (repository, number, author, labels, replies) in the middle, and an "Updated" column with the time on the right; labels keep their GitHub colors, and a count line sits above the list. The capability result now carries the last-updated time, the author, and colored labels.
- In large boxes the weather card scales the city, temperature and condition together: type sizes come from the card's measured width and height, the temperature is further capped by height, the city grows to 40px and the temperature to 200px, and the condition, highs and lows and forecast bar grow with them; a stronger shadow and top/bottom scrim keep all three readable in light and dark. Narrow boxes let the condition and highs wrap onto one line, and short boxes drop the forecast bar and the date, keeping the city, condition, temperature and highs.

### Bug Fixes

- The widget library no longer takes the size another plugin gives every dialog: it no longer declares the dialog role, so its own cap — the space above the menu — keeps the header and close button inside the window.
- The calendar and the flip clock are no longer clipped in short boxes: at 6rem the calendar drops its nav buttons and weekday row and shrinks the day numbers, and the flip clock's minimum font size follows the box height. Every widget now passes the size matrix's vertical-clipping check. The DSH balance card keeps two decimals up to a billion and shows whole numbers with an approximation mark above that; in narrow boxes it drops the currency code, tightens a step, then wraps. The card gains an optional kicker label.

### Chores

- The README status section names the version on npm as 0.1.5.

## [0.1.4] - 2026-10-18

[中文](#cn-0.1.4) | [English](#en-0.1.4)

<h3 id="cn-0.1.4">其他变更</h3>

- README 的状态一节写明 npm 上的版本。

<h3 id="en-0.1.4">Chores</h3>

- The README status section names the version on npm.

## [0.1.3] - 2026-10-18

[中文](#cn-0.1.3) | [English](#en-0.1.3)

<h3 id="cn-0.1.3">其他变更</h3>

- README 的安装一节与状态一节写明 npm 上的版本。
- 演示页的安装一节改成从 npm 安装，并列出 npm 包地址；源码仓库的链接留在原处。

<h3 id="en-0.1.3">Chores</h3>

- The README install and status sections name the version on npm.
- The demo page's install section installs from npm and links the package on npm; the source repository link stays.

## [0.1.2] - 2026-10-18

[中文](#cn-0.1.2) | [English](#en-0.1.2)

<h3 id="cn-0.1.2">其他变更</h3>

- 改从 npm 安装：`dsh plugin add dsh-widget-board`，安装目录里带着构建好的产物，不必再等 `prepare` 在安装时构建。从 GitHub 仓库安装的方式照旧可用。

<h3 id="en-0.1.2">Chores</h3>

- Install from npm with `dsh plugin add dsh-widget-board`: the tarball carries the build output, so nothing has to be built at install time. Installing from the GitHub repository still works the same way.

## [0.1.1] - 2026-10-18

[中文](#cn-0.1.1) | [English](#en-0.1.1)

<h3 id="cn-0.1.1">新增功能</h3>

- widget_define 带自检：调用进行中由看得到这个会话的页面把新组件放进代表性盒子，用组件运行时里的检查器量一遍，结论写进工具结果；没有页面接手时标 unverified。widget_define 的结果在会话正文里画出结论、问题与预览，会话重新打开时按同一份重画。检查器只剩一份，尺寸矩阵也改用它的判定（新增文字与控件被纵向截掉的判据），并且铺满组件库里每个组件。
- 组件可以调 `widget.notify({ title, body })` 发起通知：侧栏的看板入口右上角滑入未读条数，悬停读到最近一条的标题与正文，点一下看板入口之后清零；番茄钟到点会自己发一条。
- 看板从一块变成多块：顶部一条标签在几块看板之间切换，每块看板有自己的卡片、盒子与修订号；存储拆成一份索引加每块看板一份文件，旧版本的单一看板在第一次打开时自动搬成第一块看板。
- 会话里的 agent 现在能用六个工具读写看板：列组件（widget_catalog）、写或改一个组件（widget_define）、读看板上的卡片（widget_board）、放卡或改卡（widget_place）、移除卡（widget_remove）、推数据（widget_push）。工具跟着总开关出现与撤下，并带一条虚拟 skill「widget-authoring」，写组件的格式、运行时接口与盒子契约都在里面。
- 组件可以在 widget.json 里声明刷新策略：按需（默认），或「看着的时候按间隔读」。宿主上只有一条定时链，按有哪些卡片要刷新、现在有几个看板页在看算出跑不跑、跑多快；没有观众时一律不读。数据源也能声明自己需要的权限，要权限的数据源与动作一样，读之前要有人在卡片上给出授权。
- 组件可以导出成 .dshw 再导入回来，看板可以导出成 .dshboard（带上它用到的全部组件；数据与状态默不带，带 ?data=true 才带）。解包前校验路径、扩展名、文件数与大小；同 id 不同内容先回 409 并给出两边的哈希，带上 replace 才覆盖，内置与插件提供的组件永远不被覆盖。组件库浮窗里每一格有「导出」，头部有「导入」。
- 卡片右上角多了设置弹窗：组件设置、凭据、数据与权限、关于四节；props 由组件自己的 schema 生成表单，保存时宿主按同一个 schema 校验；凭据写进宿主的凭据服务，不进看板文件、导出包与工具结果。翻面组也在弹窗里挑两个槽的组件，换一个槽会重置它自己的设置，另一个槽不动。
- 组件可以声明由宿主代发的 HTTPS 请求：widget.json 里写 "source": "http" 与 request.url，地址里的 {名字} 在读取时换成卡片 props（没有时用 props schema 的默认值），主机必须列在 permissions.hosts 里；回环、内网与 IP 字面量一律拒绝，重定向不跟随，响应有超时与大小上限；request.cacheMs 给出同一个地址的缓存时长，返回的 JSON 原样作为 data 交给组件。
- 新增三个内置组件：翻页时钟、表盘与热力图。时钟把时与分逐格翻页、秒用数字滚动，可按 IANA 时区名显示；表盘用环形比例表示配额与目标，支持四种色调；热力图按日铺格子，按盒子宽度显示 16、26 或 53 周，并给出总数、有记录的天数与连续天数。
- 组件桥多了一条通用的宿主能力调用：组件在 manifest 里声明能力名，用 widget.call 传参数并拿返回值，可以取消、有超时；能力由插件注册，输入与输出按 JSON Schema 校验，要权限的能力先由人授权。内置的 DSH 余额卡声明 dsh.account.balance，直接读当前登录的 DSH 账号充值钱包与赠送钱包，不需要 API key。
- 新增两个内置组件：月历与改动。月历按周一起头铺出一个月的日期网格，有安排的日期带点，可以翻到前后月份或回到今天，翻月的位置经 state 存在宿主上；改动卡把统一的 diff 按行铺开，新增与删除标出加减号，文件路径作为分节标题。
- 会话里的 agent 多了一个工具 widget_show：把一个组件内联显示在回答里，不必切到看板。给 id 时显示看板上已有的那张卡，状态与动作双向同步；给 widget 与 props 时画一份一次性快照，它不在看板上，状态只留在页面上。视图按线上工具名注册在 tool.call.toolview 上，这次调用的载荷由工具经 presentationMeta 投影进结果的 meta，视图只读它。
- 新增三个内置组件：链接、JSON 与年度进度。链接卡把一组地址排成带首字母色块的列表，域名从地址里取；JSON 卡把一段值画成可以逐层折叠的树，值按类型着色；年度进度卡给出今年的百分比、按季度分段的进度条与剩余天数。

### 体验优化

- 卡片高度改成七档档位：6、10、14、18、22、26、30rem，缩放时在档位之间跳，不再逐像素拉伸。
- 卡片顶部的纵向位置改成每 2rem 一档：拖动与落点吸附到 0、2、4…rem，自动堆叠向下推开时向上取整，整理也落在这张网格上。
- 组件库改成按来源分组的网格，每格是组件自己的实时缩略画面；按住一格拖到看板，轻点一格加在末尾。
- 右下角的缩放手柄改成贴着卡片圆角的一段弧：静置时不画，悬停时半透明，拖动时完整露出；改变大小时，尺寸读数铺成覆盖整张卡的遮罩。
- 番茄钟的刻度进度条在矮卡片里也保留，时长范围改成 5 到 60 分钟，读数在卡片中间居中，并在开始按钮上方加了 5 分钟、25 分钟两个快捷按钮：点一下直接开始倒计时，跑起来之后这排按钮收起，不能拿来重新计时。
- 番茄钟在大卡片里把读数、刻度与按钮收进居中的一列，数字随卡片尺寸放大，开始按钮不再拉满整张卡。
- 组件在 widget.json 里声明的最小盒子（minBox）现在会生效：新卡片与拖动落点抬到下限，缩放停在下限，载入看板与组件库热重载时把低于下限的卡片抬上来；组卡取正反两面的并集。
- 组件拿到宽度与高度两个方向的尺寸档（data-box-width、data-box-height）；令牌补上间距与字号阶梯，运行时套件补 .w-frame、.w-actions、.w-scroll 三个布局原语与按档位隐藏的类。
- 删掉一张卡片时，卡片按附件磁贴入场的反向退场：淡出并缩到 0.85，250ms，曲线与磁贴入场同一条；退场走完才换快照，其它卡片这时才开始收拢。
- 动作与数据源带上了归属：跨提供方重名时后到的注册被拒绝并说明原因，组件用「提供方:名字」点名；动作可以声明自己需要的权限，声明了权限的动作要有人在卡片上给出授权（绑在这个组件版本上）之后才跑得起来，组件内容一变就要重新授权。提供方的注册现在是一个生命周期把手：撤下时目录、它名下的数据源与动作、它留下的授权与目录监视一并撤下。
- 组件库的缩略画面标成 preview 位置，组件可以在这里换一套静态排版；番茄钟的缩略画面收掉快捷时长与开始按钮，待办收掉输入行，只留标题、读数与内容。
- 看板页顶部多了一条标签：每块看板一个标签，活动标签的药丸滑过去；标签条上只放一个新建入口，切换标签时不重挂任何组件——所有看板的卡片同时挂载，看不见的那些照旧暂停。
- 内置组件的视觉收了一遍：数据卡的标题区只留标题与一条有事实的右上信息，12px 以下的等宽全大写标签、编号 kicker 与「7 POINTS」这类计数默认不再出现；字号与间距改读类型、间距令牌，数字统一等宽。状态色收进套件的 --w-tone-* 四个变量，列表与时间线再加一行读屏文字，不再只靠颜色。图表补了峰值、最新值与读屏摘要，表格补了 aria 标签与列作用域，进度条的动画从 width 改成 transform。全息卡加了一层压暗文字区的 scrim，磁吸卡把舞台收回成卡片自己的表面、去掉重复的点阵底，翻转卡背面改成前景与底色对调，浅色与深色下都从令牌来。每个内置组件补了与内容量相称的 defaultBox 与 minBox；题头去掉 kicker，说明改成一句具体的用途。
- 看板的重命名、移除与选中收进设置页里的「看板」一节：列出每块看板的标题与卡片数，标题可以就地改，只剩一块时不给移除。
- 第一次打开看板时不再把全部组件按字母序铺满一页：现在是两块看板，「我的看板」是精选的一屏（题头、天气、番茄钟、待办、日程、翻面组、改动对比、余额、时钟、活动热力图），「组件画廊」按数据展示、工具、动效模板把每个内置组件各放一张；画廊里的表格与键值写入了正常的示例内容。看板页的标签条在滚动时有了一条垫底，底部的加号后面也有一条渐隐底，不再压在卡片边缘；切到较矮的看板时底部不再有一段空白的滚动区域。已有看板的用户不受影响。
- 新增 `npm run demo`：构建一个可以直接放上静态托管的演示页。页面第一屏是插件真实的看板（可以拖动、缩放、翻面、切浅色深色，布局存在浏览器里），其后是录屏位、三个设计要点与安装命令，中英双语；看板由一个只读的浏览器端宿主驱动，需要数据源与宿主能力的组件不放进来。演示页不进发布包。
- 月历、翻页时钟、改动、表盘与热力图跟上数据卡的标题区与盒子：编号 kicker 与全大写等宽微标签默认不再出现，右上信息改成条数、周数或行数，状态色读套件的 --w-tone-*；日历的翻月与今天按钮放大到 32px，热力图图例与说明提到 12px；每张卡补了与内容量相称的 defaultBox 与 minBox。
- 新加的八个内置组件跟上视觉规范：标题区去掉编号 kicker 与大写计数，右上角改成按语言书写的事实（条数、周数、时区、年份）；字号与间距改读类型令牌与间距令牌；表盘、月历与 JSON 的状态色改用 --w-tone-*，月历的日期格补 aria 标签；每张卡补上 defaultBox 与 minBox；时钟与年度进度在卡片暂停时停下定时器。
- 看板下方的加号菜单与组件库浮窗改成按看板这一栏的中线定位：左右侧栏收放、拖宽时它们跟着卡片区走，不再按整扇窗口居中。
- 天气卡改用 Open-Meteo 的真实数据：组件自己把原始响应映射成五天预报（WMO 天气代码、双语星期与天气文字、高低温），地点与经纬度从卡片 props 取；按五小时刷新，宿主把 Open-Meteo 的响应按地址缓存同样久，重新打开看板不会连着请求接口；数据没到时显示等待，超时后写明暂时无法获取；内置看板第一次打开时旧的天气卡会自动接上数据源。
- 组件状态写入由父页面按 250 毫秒窗口合并，宿主按卡 64KB、按看板 1MB 与每秒次数限额拒绝超出的写入并显示原因；状态事件在对象合并时只带补丁；布局提交成功只回这次落定的盒子；定时刷新覆盖全部看板；看板没有选中时卡片也暂停，运行时新增 `paused` 与 `onPause`；同一份组件版本库在启动时不再重写已存在的文件。
- 定时刷新把同一块看板在同一轮到期的卡片合成一次写入，不再每张卡各写一遍整块看板；读失败的卡只影响自己。
- 打开看板时，声明了定时刷新的卡片先读一次，之后按间隔读；不用等满一个间隔才看到当下的数据。
- Windows 桌面端把看板标签条挂进窗口标题栏：标题栏让出那一条、宽度放得下时，标签条靠左挂在 Desktop 菜单之后，比页内小一号、上下留出空隙，圆角 9999；看板内容从标题栏下方开始。标签条换成 transitions.dev 的 Tabs sliding，活动标签的药丸滑过去，首帧不补间。放不下或不在桌面端时仍留在页面顶部。
- 组件在 widget.json 里声明默认数据源之后，看板上没有绑定数据源的旧卡片在加载时接上它，不必重新加卡。
- 会话工具的看板操作扩展到全部看板：widget_board 列出所有看板并可指定读哪一块，widget_place 可把新卡放到指定的看板，widget_push 与 widget_remove 按全工作区唯一的卡片 id 找到那张卡，不必先切换选中的看板。
- 看板页只挂当前看板的卡片：切换标签时旧的卡片卸载、新的重新挂载，iframe、计时与动画的成本收在一块看板内。组件在切回来时重新初始化，界面状态与数据由宿主恢复。
- 提供方的服务类型现在有一个只含类型的入口（`dsh-widget-board/service`）：用 `import type` 取类型，运行时只走服务，从 `service.apiVersion` 读版本，不复制常量，也不为绕开规则添加 `dsh.client.external`。客户端产物只依赖平台种子，这一条由构建检查；原生组件的重名注册被拒绝并保留先到的那一个，把手名下的数据源与动作必须与把手同名。插件停用或卸载时，组件、数据源、动作与它留下的授权一起撤下，卡片保留并显示不可用，启用之后恢复。
- 内置组件的视觉统一：标题区不再带英文眉标与编号，右上角的统计随界面语言显示；番茄钟与天气回到单色基调，强调色只留给进度、当前项与主按钮，饱和色只留给图片、全息与磁吸卡，这几张在深色下各有一套从看板底色推出来的明度；翻转卡用令牌的正反两面；数字、表盘、时钟、翻转卡、表格、待办空态与余额按高度档位放大读数；图表补上面积填充、刻度值与末端数据点；天气预报每天带温度，「今天」按预报所在地的日期判定，缓存跨零点后自动丢掉过去的日子；题头右侧改成一块缩小的看板图案；键值卡与 Markdown 卡的示例收短，滚动区在行首吸附，Markdown 卡的最小高度抬到 18rem 以放下默认内容；余额卡没有登录时显示「登录后显示余额」，只有调用出错才用错误色；时钟、改动、表盘与热力图的默认盒子按内容量重新取过：改动与热力图默认两列宽。

### 问题修复

- 从仓库安装时这个包自己构建一次：`prepare` 跑构建，装出来的包里带上 `lib/host/index.js`，不再因为缺宿主半边而启用失败；lint 在发布入口指向 `lib/` 时要求 `scripts.prepare` 存在。
- 看板页顶部的标签条不再被内容压短：它保持自己的高度，药丸套住活动标签，文字不会再跑到条外、药丸落到文字下方。
- 加卡片时的第一次数据读取也过授权：要权限的数据源在有人于卡片上给出授权之前不再被读一次，加卡请求按 403 回给界面，卡片留在看板上；请求本身失败时只记一条日志，不再让加卡失败，卡片的数据留空。
- 设置页里的「看板」一节重新画得完整：它不再与卡片右上角的设置按钮共用样式类名——卡片按钮的绝对定位与 20px 尺寸曾一并套在设置面板上，把这一节压成一个小点。
- 加卡片时组件库立刻收起，不等宿主写完：数据源读得慢时，晚收会把用户在这期间重新打开的组件库关掉。

### 其他变更

- 新增尺寸矩阵检查（npm run matrix，并接入 npm run verify）：每个内置组件在代表性的看板盒子与缩略画面里检查横向溢出、空画面、被裁的可见控件与控制台错误。
- 新增 `node scripts/worktree.mjs remove <路径>`：`.debug/` 下借主树 `node_modules` 的临时工作树先摘掉顶层链接再交给 git，Windows 上不再顺着链接删掉主树的目录；`scripts/lint.mjs` 只允许这一处发出删除工作树的命令，`packages/testing/` 补一条回归测试。

<h3 id="en-0.1.1">New Features</h3>

- widget_define is self-checked: while the call runs, a page showing the session puts the new widget into representative boxes and measures it with the inspector in the widget runtime; the verdict lands in the tool result, and no page means unverified. The widget_define result shows the verdict, the problems and a preview inline in the conversation, redrawn the same way when the session reopens. The inspector now exists once: the size matrix uses its judgement too (with vertical text and control clipping added) and covers every widget in the library.
- Widgets can call `widget.notify({ title, body })` to raise a notification: the Board entry in the sidebar slides in the unread count, hovering reads the latest title and body, clicking the entry clears it, and the pomodoro raises one when its session ends.
- The board now holds several boards: a tab strip at the top switches between them, and each board keeps its own cards, boxes and revisions; storage splits into one index plus one file per board, and an older single board is carried over as the first one when it opens.
- An agent in a session can now read and write the board with six tools: list widgets (widget_catalog), write or replace a widget (widget_define), read the cards on the board (widget_board), place or change a card (widget_place), remove a card (widget_remove), and push data (widget_push). The tools follow the master switch, and a virtual skill named widget-authoring carries the widget format, runtime interface and box contract.
- A widget can declare a refresh policy in widget.json: on demand (the default) or "read on an interval while watched". One timer on the host decides whether and how fast to run from which cards ask for it and how many board pages are watching; nothing is read without a viewer. A data source can also declare the permissions it needs, and a gated source is granted on the card before it can be read, exactly like a gated action.
- A widget can be exported as .dshw and imported back, and a board as .dshboard with every widget it uses embedded (data and state are left out unless ?data=true). Packages are checked for paths, extensions, file count and size before they are unpacked; the same id with different content answers 409 and names both hashes, and only replace overwrites — built-in and plugin-provided widgets are never overwritten. Each tile in the library panel has an Export, and its header has an Import.
- Cards gain a settings modal with four sections: widget settings, credentials, data and permissions, and about. Props render from the widget's own schema and the host validates them against the same schema on save; credentials go to the host's credential service and never enter board files, exports or tool output. A flip group also picks its two slot widgets in the modal: replacing one resets that slot's own settings and leaves the other alone.
- A widget can declare an HTTPS request the host makes for it: write "source": "http" and request.url in widget.json. Each {name} in the URL is replaced from the card's props (or the props schema default), and the host must be listed in permissions.hosts. Loopback, private and IP-literal hosts are refused, redirects are not followed, and responses have a timeout and a size cap; request.cacheMs sets how long the same URL is cached, and the returned JSON becomes the widget's data as-is.
- Adds three built-in widgets: a flip clock, ring gauges and a heatmap. The clock flips hours and minutes cell by cell and rolls the seconds, and takes an IANA time zone; the gauges show quotas and goals as rings in four tones; the heatmap lays out daily cells across 16, 26 or 53 weeks by box width and reports totals, active days and a streak.
- The widget bridge gains a generic host-capability call: a widget declares capability names in its manifest and uses widget.call with arguments and a return value, with cancellation and a timeout; plugins register capabilities, arguments and results are checked against JSON Schema, and one with a permission needs a person's grant first. The built-in DSH balance card declares dsh.account.balance and reads the recharge and bonus wallets of the signed-in DSH account, with no API key.
- Adds two built-in widgets: a calendar and a diff. The calendar lays a month out from Monday with a dot on days that have plans, steps to the previous or next month or back to today, and keeps the shown month in host state; the diff card prints a unified diff line by line with add and remove signs and file paths as section headings.
- A session agent gains widget_show: it draws a widget inline in the answer itself, with no panel switch. Passing an id shows that card from the board, sharing state and actions both ways; passing a widget with props draws a one-off snapshot that is on no board and keeps its state only on the page. The view registers on tool.call.toolview by wire tool name, and the tool projects this call's payload into the result meta through presentationMeta, which is all the view reads.
- Adds three built-in widgets: links, JSON and year progress. The links card lists addresses with a letter mark and the host taken from each address; the JSON card draws a value as a tree that folds level by level with values colored by type; the year-progress card shows the percentage of the year, a bar split into quarters and the days left.

### Improvements

- Card height now snaps to seven steps — 6, 10, 14, 18, 22, 26 and 30 rem — so resizing jumps between steps instead of stretching by the pixel.
- Card tops now snap to 2 rem steps: dragging and dropping land on 0, 2, 4… rem, automatic stacking rounds up to the grid, and Tidy uses the same rows.
- The widget library is now a grid grouped by source, each tile showing a live thumbnail of the widget itself; hold a tile to drag it onto the board, or tap one to add it at the end.
- The bottom-right resize handle is now an arc that follows the card's rounded corner — hidden at rest, semi-transparent on hover and fully shown while dragging; while resizing, the size readout becomes a mask over the whole card.
- The pomodoro keeps its tick progress bar in short cards, spans 5 to 60 minutes, centers the readout in the card, and adds 5-minute and 25-minute buttons above Start that begin the countdown right away; once a session runs, that row is hidden so it cannot restart the clock.
- Large pomodoro cards center the readout, ticks and buttons in one column, scale the clock with the card, and stop stretching Start across the whole card.
- The minimum box a widget declares in widget.json now applies: new cards and drop points are raised to it, resizing stops at it, and cards below it are raised when a board loads or the library hot-reloads; a flip group uses the union of both sides.
- Widgets now get width and height size classes (data-box-width, data-box-height); the token set gains spacing and type scales, and the runtime suite gains the .w-frame, .w-actions and .w-scroll layout primitives plus size-class hiding helpers.
- Removing a card now plays the attachment tile's entrance in reverse — fade out and shrink to 0.85 over 250 ms on the same curve — and the board swaps the snapshot only after the exit, so the other cards start closing in afterwards.
- Actions and data sources now carry an owner: a duplicate name from another provider is refused with a reason and a widget can address one as "provider:name". An action can declare the permissions it needs, and such an action only runs after a person grants it on the card (bound to that widget version); changing the widget asks again. A provider registration is now a lifecycle handle: disposing it removes the directory, the data sources and actions registered under it, its leftover grants and its directory watch.
- Library thumbnails now carry the preview placement so a widget can switch to a static layout there; the pomodoro thumbnail drops the quick-length and Start buttons, and the to-do thumbnail drops the input row, keeping the title, readout and content.
- The board page gains a tab strip: one tab per board with a pill that slides to the active one, a single New entry on the strip, and no widget is remounted when you switch — every board's cards stay mounted, and the ones you cannot see stay paused.
- The built-in widgets had a visual pass. Data cards now show a title plus one factual meta line: the sub-12px uppercase mono labels, numbered kickers and counts such as '7 POINTS' are gone by default, type and spacing read from tokens, and numbers share tabular figures. Status colors live in four suite-level --w-tone-* variables, and list and timeline rows carry a screen-reader status line so color is not the only signal. The chart gains peak and latest values plus a spoken summary; the table gains an aria label and column scopes; the progress bar animates transform instead of width. The holographic card gets a text-side scrim, the magnetic card turns its stage back into the card surface and drops the duplicate dot pattern, and the flip card's back swaps foreground and background, both from tokens in either theme. Every built-in widget declares a defaultBox and minBox suited to its content; the board hero loses its kicker and gains a concrete tagline.
- Renaming, removing and selecting a board move into a Board section in settings: it lists each board with its title and card count, the title can be edited in place, and the last remaining board cannot be removed.
- A first launch no longer pours every widget onto one page in alphabetical order. It now creates two boards: "My board", a curated first screen (hero, weather, pomodoro, to-do, calendar, flip group, diff, balance, clock, activity heatmap), and "Widget gallery", one card per built-in widget grouped into data display, tools and motion templates, with sensible sample content in its table and key-value cards. The tab strip now has a backing while the board scrolls, the add button sits on a fading base instead of on top of card edges, and switching to a shorter board no longer leaves blank scroll space at the bottom. Existing boards are untouched.
- New `npm run demo` builds a demo page you can drop onto static hosting. The first screen is the plugin's real board (drag, resize, flip, light and dark, with the layout kept in the browser), followed by a slot for a recording, three design points and the install command, in Chinese and English. A read-only host running in the browser drives the board; widgets that need data sources or host capabilities are left out. The demo page is not part of the published package.
- Calendar, flip clock, diff, gauge and heatmap join the data-card header and box system: numbered kickers and uppercase mono micro-labels are gone by default, the top-right fact is now a count of events, weeks or lines, and status colors read the suite's --w-tone-* variables. Calendar's month controls grow to 32px, the heatmap legend and caption move to 12px, and each card declares a defaultBox and minBox suited to its content.
- The eight new built-in widgets follow the visual pass: titles drop numbered kickers and uppercase counts, and the top-right meta becomes a factual line in the current language (items, weeks, time zone, year); type and spacing read from the type and spacing tokens; the gauges, calendar and JSON take their status colors from --w-tone-*, and calendar days gain aria labels; every card declares a defaultBox and minBox; the clock and year progress stop their timers while the card is paused.
- The bottom plus menu and the widget library now centre on the board column: collapsing, expanding or dragging the sidebars keeps them on the card area's midline instead of the window's.
- The weather card now reads real data from Open-Meteo: the widget itself maps the raw response into a five-day forecast (WMO weather codes, bilingual weekdays and conditions, highs and lows), with the place and coordinates taken from the card props. It refreshes every five hours and the host caches the Open-Meteo response per URL for as long, so reopening the board does not hit the API again; it shows a waiting state until data arrives and names the failure after a timeout. Existing weather cards are bound to the source when their board is first opened.
- Widget state writes are coalesced in a 250 ms window in the parent page; the host rejects writes over 64 KB per card, 1 MB per board or the per-second write limits and shows the reason. State events carry an object patch, a successful layout commit returns only the boxes it stored, scheduled refresh covers every board, cards pause when their board is not selected, the runtime gains `paused` and `onPause`, and the version store no longer rewrites blobs that already exist at startup.
- Scheduled refresh batches the cards that are due on the same board into one write instead of rewriting the whole board once per card; a failed read only affects its own card.
- When a board is opened, cards with an interval refresh read once right away and then on their interval, so current data appears without waiting a full interval.
- On the Windows desktop the board tab strip now rides in the window's caption row: when the shell reserves that row and the strip fits, it sits at the left after the desktop menu, a size smaller than in the page with air above and below and 9999px corners, and the board starts below it. The strip now uses transitions.dev's Tabs sliding, with the pill sliding to the active tab and no tween on first paint; when it does not fit, or outside the desktop, it stays at the top of the page.
- Once a widget declares a default data source in widget.json, existing cards on a board that have none are bound to it when the board loads, without re-adding them.
- The session tools now work across all boards: widget_board lists every board and reads a chosen one, widget_place can add a card to a chosen board, and widget_push and widget_remove find the card by its workspace-wide instance id without switching the selected board first.
- The board page mounts only the active board's cards: switching tabs unmounts the old cards and mounts the new ones, so iframe, timer, and animation costs stay within one board. Components initialize again when switched back, with UI state and data restored from the host.
- Provider service types now have a type-only entry (`dsh-widget-board/service`): import types with `import type`, call through the service at runtime, read the version from `service.apiVersion`, and never add `dsh.client.external` to get around the rule. The client artifact depends only on the platform seeds, and the build checks it; a duplicate native widget id is refused with the first registration kept, and a handle's data sources and actions must carry the handle's provider. Disabling or unloading a provider withdraws its widgets, data sources, actions and leftover grants, leaves its cards in place as unavailable, and restores them when it returns.
- Built-in widget visuals are unified. Title areas no longer carry English eyebrows or numbers, and the top-right counts follow the interface language. Pomodoro and weather return to the monochrome base with the accent reserved for progress, the current item and the primary button; saturated color stays on the image, holographic and magnetic cards, each with a dark-scheme value derived from the board background, while the flip card uses the token pair on its two faces. Stat, gauge, clock, flip card, table, the todo empty state and balance scale their readouts by height tier. The chart gains an area fill, tick values and an end dot. Each weather forecast day shows its temperature, and "today" follows the forecast location's date, dropping past days from a cached response. The board hero art becomes a miniature board. The key-value and Markdown samples are shorter, scroll areas snap to row starts and the Markdown card's minimum height is raised to 18rem so its default content fits. The balance card shows "Sign in to see your balance" when no account is signed in and uses the error color only when the call fails. Clock, diff, gauge and heatmap get default boxes sized to their content, with diff and heatmap two columns wide by default.

### Bug Fixes

- The package now builds itself when installed from the repository: `prepare` runs the build, so the installed copy carries `lib/host/index.js` and no longer fails to activate without its host half; lint requires `scripts.prepare` whenever a published entry points into `lib/`.
- The tab strip at the top of the board page no longer collapses under tall content: it keeps its height and the pill stays on the active tab, so labels no longer sit outside the strip with the pill below them.
- The first data read when a card is added now goes through grants too: a gated source is not read before a person allows it on the card, the add request answers 403, and the card stays on the board. If the request itself fails, the add still succeeds with empty data and the reason goes to the log.
- The Board section in settings draws in full again: it no longer shares a style class with the settings button in a card's corner, whose absolute positioning and 20px box used to apply to the settings panel too and squeeze the section into a dot.
- The library panel now closes as soon as a card is added instead of waiting for the host to finish, so a slow data source cannot close the panel the user reopened in the meantime.

### Chores

- Adds a size-matrix check (npm run matrix, wired into npm run verify): every built-in widget is checked in representative board boxes and the thumbnail view for horizontal overflow, an empty surface, clipped visible controls and console errors.
- Adds `node scripts/worktree.mjs remove <path>`: a scratch worktree under `.debug/` that borrows the main tree's `node_modules` has its top-level links unlinked before git is handed the directory, so Windows no longer deletes the directories those links name; `scripts/lint.mjs` allows the worktree removal command in that one place only, with a regression test in `packages/testing/`.

## [0.1.0] - 2026-10-17

[中文](#cn-0.1.0) | [English](#en-0.1.0)

<h3 id="cn-0.1.0">新增功能</h3>

- 侧栏多一个「看板」入口，中栏打开一页空看板。
- 第一张卡片：天气卡。天空、图标、温度与天气文字随预报日一起过渡，尺寸族在窄窗口里降级，系统要求减弱动效时天空静置。
- 组件热重载：宿主监视 `lib/`，组件或运行时一改就重读，在线页面按新哈希把卡片重挂，不用刷新。
- 番茄钟卡片：选一段专注时长开始倒计时，剩余分钟、进度刻度与按钮文字跟着走。
- 待办卡片：一张卡片上的清单，回车加一条、勾掉做完的，进度条跟着走；条目存在宿主上，切走再切回、页面重载之后都还在。
- 三个通用卡片动效模板：翻转卡、磁吸卡、全息卡；套件提供动效与指针行为，组件只填 props 里的文案。
- 八个通用数据组件：数字、列表、表格、图表、进度、键值、时间线与图片；内容由 data 填、标题由 props 改，共用 .t-data 骨架。
- 翻面组原型：正反各一张普通卡片，共用一个卡片盒子，鼠标移上去翻面；固定为数字与图表，从组件库加入，整组移除。
- Markdown 与代码卡：GFM 排版、表格、引用与按语言高亮的代码块；新增精选库 marked 与 highlight，随插件内联进组件文档，不联网。
- 组件库有了三个来源：包内的内置组件、`$DSH_HOME/widget-board/widgets/` 里的用户组件，以及插件经 `widgetBoard` 服务注册的目录。版本按内容哈希留在磁盘上，跨重启可用；某个组件坏掉只让它自己不可用，看板里的卡片显示原因与移除入口。
- 看板题头多了一个添加组件的按钮：从组件库按来源分组挑一个，卡片出现在最矮的一列底部；卡片的右上角可以把它移除。
- 组件的按钮有了去处：`window.widget.action` 发出的动作由宿主交给注册的动作执行，只有 manifest 里声明过的动作才会被接受。插件可以经 `widgetBoard.registerAction` 提供动作。
- 插件可以把组件画在页面里：浏览器侧的 `widgetBoard.registerWidgetType` 登记一个 React 组件，与组件库里同 id 的组件对上之后，卡片改用这个组件渲染，参数与 `window.widget` 同形，抛错只废掉那一张卡。组件还可以在 manifest 里声明默认的数据源，加卡片时按它取第一次数据。仓库带了一个提供方 fixture，冒烟装上它走一遍注册、显示与移除。
- 看板下方出现居中的菜单：添加组件打开悬浮的组件库，按住一行拖到看板可指定落点；整理把卡片按阅读顺序密排；刷新让宿主重读组件库并重挂卡片。

### 体验优化

- 新增的内置组件自动出现在已有的看板上：加入卡片的面板做出来之前，这是看到新组件的唯一路径。
- 卡片内部的控件不再跟随宿主的强调色：切换栏药丸、选中文字、主按钮与焦点框改用卡片画面自己的墨色。
- 卡片的握手不再随每次快照刷新重建：props、data、state 的更新走各自的消息。切回看板时先用上一份快照画出内容，再取最新的。
- 卡片的界面状态存在宿主上：番茄钟切走再切回、页面重载之后接着计时，天气卡记得选中的是哪一个预报日。组件的 `setState` 现在有地方落，重挂之后经 `init` 拿回来。
- 看板改成卡片盒子：卡片可以拖动位置、缩放宽高，组件按卡片给的盒子重新排版；布局存在宿主上，刷新与别的窗口都跟着走。
- 番茄钟显示到秒：剩余时间按 `mm:ss` 走，换数字时把数字分成上下两半翻页——变大翻页上去，变小翻页下来。翻页做成了套件的原语（`.t-flip`），转动的半页画组件自己的底色，翻转过程中看不出多出一块。
- 看板换了外观：左侧题头、右侧点阵与字模图案，卡片右下角的蓝色手柄在拖动时显示实时尺寸。
- 拖动时卡片跟着指针走，松手后的落点用虚影标在格子里；缩放时卡片跟着右下角走，尺寸读数显示当前大小。
- 看板下方菜单改成参考 gooey-plus-menu 的扇面：加号化开成三个图标动作，底色、桥接与投影由同一张 SVG goo 滤镜画出，展开按 40ms 错峰，收起时整块下沉 5px 再回弹。
- 原来的固定题头改成组件库里的看板题头卡，可以拖动、缩放、移除；旧看板升级时补一次这张卡，添加按钮只留在下方菜单。
- 卡片状态与数据的写入不再让每个开着的页面重取整份看板：宿主推的是这张卡改了什么，页面就地合并。布局提交同理。
- 切换浅色深色、换皮肤或改系统动画偏好时，卡片里的组件当场跟着变，不再等重新加载；组件的文案与文档的 `lang` 也跟着宿主的界面语言走。

### 问题修复

- 看板快照读不出来：插件路由改到 `/api/widget-board`，浏览器半边改用文档相对地址。桌面外壳的页面来源是自定义协议，只有 `/api/*` 会被转给宿主。
- 深色下卡片四角露出白色：iframe 的文档画布在卡片圆角之外是白的，而 `border-radius` 裁不动 iframe 的内容。外壳改用 `clip-path` 按圆角令牌裁剪，卡片的边框与投影也由外壳画，组件只管自己的画面。
- 热重载之后页面里指向旧哈希的帧不再变成 404：宿主留着一个组件出现过的若干版本，按哈希取文档。
- 偶发加载不出内容：构建重写 `lib/` 的瞬间，宿主可能读到空的运行时并把没有运行时的文档发给卡片。构建改成先写临时文件再改名，宿主拒收空资产并沿用上一份；卡片六秒收不到任何消息就在卡片上说明没接上。
- 卡片外圈那道一像素的浅色描边去掉了：卡片的边由它自己的画面收口，外壳只留投影。
- 新组件不用重启宿主也能出现在看板上：热重载读到组件库里的新组件时，看板给它补一张卡。之前只在启动时补，改组件看得见、加组件得重启一次。
- 翻面与磁吸卡片的 iframe 不再露白：画布先铺一层宿主底色和点阵，翻面时卡片两侧与组件留白都跟着主题走。

<h3 id="en-0.1.0">New Features</h3>

- A Board entry in the sidebar, opening an empty board page in the centre column.
- The first card: weather. Sky, icon, temperature and condition transition together as the forecast day changes; the size family degrades in a narrow window, and the sky stands still when the system asks for reduced motion.
- Widget hot reload: the host watches `lib/`, re-reads the library when a widget or the runtime changes, and open pages remount their cards on the new hash without a refresh.
- Pomodoro card: pick a focus length and start; the remaining minutes, the progress ticks and the button label follow the session.
- To-do card: a list on a card — press Enter to add, tick what is done, and the progress bar follows; items live on the host, so they survive a panel switch or a page reload.
- Three reusable card templates: flip, magnetic and holographic; the runtime suite owns the motion and pointer behaviour, and props own the copy.
- Eight generic data widgets: stat, list, table, chart, progress, key-value, timeline and image; data fills the content, props change the headings, and all share the .t-data skeleton.
- Flip group prototype: two ordinary cards, one per side, sharing one card box and flipping on hover; fixed to stat and chart, added from the library and removed as a group.
- Markdown and code card: GFM typesetting, tables, quotes and language-highlighted code blocks; adds the curated marked and highlight libraries, inlined into widget documents and kept offline.
- The widget library reads three sources: the built-in widgets in the package, the reader's own under `$DSH_HOME/widget-board/widgets/`, and directories that plugins register through the `widgetBoard` service. Versions are kept on disk by content hash across restarts, and one broken widget only takes itself out — its cards show the reason and a way to remove them.
- The board header has an add-widget button: pick from the library, grouped by source, and the card lands at the bottom of the shortest column. A card's top-right corner removes it.
- A widget's buttons have somewhere to go: an action sent through `window.widget.action` runs the registered action on the host, and only actions declared in the manifest are accepted. Plugins can provide actions through `widgetBoard.registerAction`.
- Plugins can draw a widget in the page: the browser-side `widgetBoard.registerWidgetType` registers a React component, and once it matches a library widget by id the card renders it with the same parameters as `window.widget`, while a throw only breaks that one card. A widget can also name a default data source in its manifest, read when the card is added. The repository ships a provider fixture that the smoke installs, renders and removes.
- A centred menu now sits at the bottom of the board: Add opens a floating library whose rows can be dragged onto a chosen column, Tidy compacts all cards in reading order, and Refresh re-reads the library and remounts the cards.

### Improvements

- New built-in widgets appear on an existing board by themselves until the add-card panel exists.
- Controls inside a card no longer take the host's accent colour: the switcher pill, the selected label, the primary button and the focus rings use the card's own ink.
- A card's handshake is no longer rebuilt on every snapshot refresh — prop, data and state updates travel on their own messages. Returning to the board draws the last snapshot first, then refreshes it.
- A card's interface state lives on the host now: the pomodoro keeps counting across a panel switch or a page reload, and the weather card remembers which forecast day was open. Widget `setState` has somewhere to land and comes back through `init` after a remount.
- The board is a grid of card boxes now: drag a card to move it, resize it from the corner, and the widget lays itself out inside the box. Layouts live on the host and survive reloads and other windows.
- The pomodoro shows seconds now: the remaining time counts down as mm:ss and each digit turns over in halves — up when it grows, down when it shrinks. The flip is a suite primitive (`.t-flip`) whose page paints the widget's own background, so a turning half does not show a slab.
- The board has a new look: an editorial masthead with a dot grid and a character field, and a blue corner handle that shows a card's live size while it is being resized.
- A dragged card follows the pointer while a ghost marks the grid cell it will land in; resizing follows the bottom-right corner and the size readout tracks the current size.
- The bottom menu now follows the gooey-plus-menu fan: the plus splits into three icon actions whose fill, bridges and shadow come from one SVG goo filter, with a 40 ms stagger on open and a 5 px dip before the close settles.
- The fixed masthead is now a Board hero card in the widget library that can be dragged, resized and removed; older boards receive the card once on upgrade, and Add lives only in the bottom menu.
- A card state or data write no longer makes every open page refetch the whole board: the host pushes what changed on that card and the page merges it in place. Layout commits work the same way.
- Switching light and dark, changing skin or the system motion preference updates the components in place instead of waiting for a reload, and the widget document's `lang` follows the host's interface language.

### Bug Fixes

- The board snapshot failed to load: the plugin's routes moved under `/api/widget-board` and the browser half now uses document-relative addresses. The desktop shell serves the page from a custom protocol and only forwards `/api/*` to the host.
- Card corners showed white in dark mode: the iframe document canvas is white outside the card's rounded corner, and border-radius does not clip iframe content. The page clips each card with clip-path to the shared corner-radius token, and draws the card border and shadow itself.
- A frame still pointing at the previous hash no longer 404s after a reload: the host keeps the versions a widget has appeared as and serves documents by hash.
- Intermittent empty cards: while a build rewrote `lib/` the host could read an empty runtime and serve documents without it. The build now writes each artifact to a temporary file and renames it, the host refuses empty assets and keeps the previous ones, and a card that hears nothing for six seconds says so on the card.
- The one-pixel light outline around each card is gone: a card's edge is its own artwork now, and the page only draws the shadow.
- A new widget reaches the board without restarting the host: when a hot reload finds a widget the board has no card for, one is added. Before, that only happened at startup, so editing a widget showed up but adding one needed a restart.
- Flipping and magnetic cards no longer show a white iframe backdrop: the document canvas now paints the host background and dot grid, so the sides of a flipping card and any empty space follow the theme.


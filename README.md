# dsh-scholar-board

[English](README.en.md) · [在线演示](https://study0915.github.io/dsh-scholar-board/)

DeepSeek Harness（DSH）个人学术工作台与组件看板插件。侧栏一个入口、中栏科研工作台与可切换的原布局，配合统一的 520px 右侧滑出记录编辑抽屉，用来打理通信、光电、信号处理及理工科硕博日常的论文、文献、实验、组会与事务。所有共享记录存放在本机宿主目录中，默认空白冷启动，不附带云同步或账号系统。

<p align="center">
  <img src="docs/images/scholar-light.png" alt="浅色下的日常科研看板：科研总览、小论文、文献阅读与文献追踪" width="49%">
  <img src="docs/images/scholar-dark.png" alt="深色下的日常科研看板" width="49%">
</p>

## 安装

当前源码要求 Node.js `^24.22.3 || >=26.13.1`、DeepSeek Harness `>= 0.2.3-alpha.4`。安装插件前请确保 `dsh` 和 `pnpm` 命令可用。

**从 v0.8.0 起，正式版包含科研工作台。** 默认脚本安装 GitHub 最新正式版，并在 DSH 配置里保留对应版本的下载地址。使用本地文件安装时请保留该文件，供后续重装依赖时使用。

### 方式一：安装已发布的预构建包

Linux / macOS：

```sh
curl -fsSL https://raw.githubusercontent.com/Study0915/dsh-scholar-board/main/scripts/install.sh | bash
```

Windows PowerShell：

```powershell
irm https://raw.githubusercontent.com/Study0915/dsh-scholar-board/main/scripts/install.ps1 | iex
```

也可下载 [GitHub Releases](https://github.com/Study0915/dsh-scholar-board/releases) 中的预构建 `.tgz` 后直接安装：

```sh
dsh plugin --profile web add https://github.com/Study0915/dsh-scholar-board/releases/download/v0.8.1/dsh-scholar-board-0.8.1.tgz
# 或使用本地文件：
dsh plugin --profile web add ./dsh-scholar-board-0.8.1.tgz
```

### 方式二：从源码开发安装

```sh
git clone https://github.com/Study0915/dsh-scholar-board.git
cd dsh-scholar-board
npm ci
dsh plugin --profile web add "$PWD"
```

## 科研工作台

首次打开新版会添加并选中科研工作台。顶部按任务定位，窄屏自动变为单列。在「原布局」中选回旧看板，下次启动会记住选择。旧看板与工作台共用本地记录，布局互相独立。

V10 在页首提供「专注计时」和「日历计划」。点「＋」加入原版组合，已有组合直接打开。已有可合并的独立卡时，按钮会标明「合并」。小窗口也可以通过工具箱找到它们。点击「今日行动」里的日期查看当天到期的行动，再点一次返回原筛选。实验研究只统计明确关联到方案的运行，论文阶段条只标记已有记录的阶段。

| 卡片 | 卡内入口 |
|---|---|
| 今日行动 | 今天（逾期、今天到期、受阻和未排期）、全部行动、科研活跃 |
| 组会与回顾 | 会议记录、进度回顾、下次提纲 |
| 文献管理 | 阅读、追踪、标准。按版本记录技术规范、条款笔记和变更请求 |
| 实验研究 | 方案、运行、比较。从方案新建运行会带上来源 |
| 论文写作 | 小论文、毕业论文。分开管理进度、图表、修回、章节与待补实验 |
| 课题与项目 | 研究课题、横向项目、成员。项目内按概览、事项和交付验收查看 |

点击顶部「查找功能或记录」，或在工作台按钮上按 `/`。输入「实验比较」「进度回顾」可以直接定位；输入「阅读笔记」「投稿与修回」再选记录，就能打开对应编辑页。留空时可快速新建或继续编辑最近的记录。使用方向键选择，回车打开，Esc 返回。

今日行动可筛选逾期、今天到期、受阻和未排期事项。超过六项时可展开。勾选完成后可补写完成说明，受阻原因直接显示在行动下方。

组会反馈每行写一条，保存后勾选「反馈转行动」。在今日行动中点开事项，记录完成说明或受阻原因。回到组会选择会议，进入「进度回顾」，逐项或分组勾选想汇报的行动和未决问题。点「准备下次提纲」预览内容，可返回调整，再点「带入新提纲」。抽屉里可修改内容，保存后才新增会议。

工具箱支持按功能或旧名称搜索。科研任务用「行动项」，随手记用本卡独立的「临时清单」，报销等用「个人事务」。归档与回收站按需加载。在同一抽屉中切换到详情、再返回编辑会保留子页和草稿，关闭时放弃的内容不会保留。

### 标准阅读

在「文献管理 → 标准」选择「登记标准」，填写标题、组织、规范编号和版本号。保存后，组织、编号、Release 和版本号锁定。查阅原文后可以填写核查日期，或点「今天已核查」。用「登记新版」建立独立记录，旧版条款、变更请求（CR）和核查日期都保留在原版。

在「条款笔记」中记录章节位置、理解和设计依据，选取横向项目的需求和交付物，也可关联研究方案与运行。在卡片里搜索条款、设计或 CR，点击结果直接定位到对应条目，按回车打开第一项。首页「查找功能或记录」支持按规范编号查找不同版本。标准目录仅提供外链，版本由你手动核查。

已有文献组升级或从备份导入后会补上「标准」标签。安装 v0.8.1 的用户可从当前源码体验此功能。在线演示在 Daily Research 中展示静态摘要，完整编辑需要 DSH。

### 工具组合

在科研首页打开「工具箱 → 组合卡」，或在原布局通过底部「＋」进入组件库，切到「组合卡」。点选「番茄钟」「临时清单」等标签即可加入整组并打开对应工具。也可以直接用首页查找，结果会标明「加入」「合并」或「打开」。加入的组合会出现在顶部导航。

| 分区 | 组合 |
|---|---|
| 效率工具 | 专注计时、日历计划、生活助手 |
| 课程与个人 | 校园与个人 |
| 数据与开发 | 用量与余额、会话概览、运行与容量、代码仓库、数据查看 |
| 内容与动效 | 内容展示、动效卡片 |

升级不会自动调整原布局。选择「合并」会使用当前看板已有的独立单卡，保留已保存的清单、设置与数据，并补齐缺少的成员。若有多张同类单卡，则另建组合，保留全部原卡。翻面组独立保留。选择「拆分」后所有成员都会成为单卡，位置按当前看板重新安排。需要单独添加、拖放或浏览市场时，切到「单卡」。

### 原布局

| 标签 | 包含卡片 |
|---|---|
| 日常科研 | 科研总览、小论文、文献阅读、文献追踪、运行记录、组会记录、科研活跃热力图、行动项 |
| 学业与项目 | 毕业论文、研究课题、研究记录、横向项目、课程、成员 |
| 效率工具 | 看板题头、天气、番茄钟、临时清单、翻页时钟、月历/今日运势翻面组、DSH 余额、个人事务、学术入口、热力图 |
| 组件画廊 | 全部内置小组件按类别排列 |

<p align="center">
  <img src="docs/images/records-study-light.png" alt="浅色下的学业与项目看板" width="49%">
  <img src="docs/images/drawer-light.png" alt="520px 右侧滑出记录编辑抽屉（含 DOI 查询与复制 BibTeX）" width="49%">
</p>

## 核心功能

- **极简卡片与统一抽屉编辑**：卡片只保留核心指标、焦点条目、阶段筛选与单步录入；完整字段、关联选择、反向引用、归档/回收站与 `Ctrl/Cmd+S` 保存集中在 520px 右侧滑出抽屉，支持跨来源栈导航与修订冲突提示。
- **文献智能收录与 BibTeX**：文献卡单框识别 DOI、`doi.org` 链接、arXiv ID/链接及 BibTeX（含单行粘贴），经 `DOI → arXiv 主 ID → URL` 三级查重；新建文献一律设为「待读」。抽屉与卡片焦点区均支持一键复制规范 BibTeX（`@article` / `@inproceedings` / `@misc`）。
- **跨学科实验模板**：内置信号处理、光检测、语音识别、AI/机器学习训练与通用理工五套实验方案模板。
- **隐私安全的 `.ics` 日历导出**：在设置页「记录备份」或科研总览右上角「导出日历」生成标准 RFC 5545 日历（纯日期为全天事件，时刻按 IANA 时区换算 UTC，仅含标题前缀与日期，不写入本地路径或备注）。
- **DSH 会话科研助手与差异审批**：提供 `scholar_records_read`（只读检索、并发安全）与 `scholar_records_propose`（生成待确认建议）。AI 建议保存在独立的 `proposals.json`，拒绝越权自动标记「已理解 / 已完成 / 成功 / 已投稿 / 已接收」，必须在会话内联卡片或看板「待确认建议」抽屉逐项勾选确认并校验修订号后才会写入。
- **备份与可选示例数据**：设置页支持导出/导入 gzip `.dshrecords`（导入前预览条数且不覆盖已有记录）；提供「载入示例数据 / 清理示例数据」按钮，示例记录 ID 单独登记，清理时不影响个人记录。
- **开放组件契约**：内置组件与用户组件采用相同目录格式（`widget.json`、`index.html`、`style.css`、可选 `main.js`），运行在严格 CSP 沙箱 iframe 中，通过 `window.widget` 与 `window.widget.scholar` 访问共享能力。

<p align="center">
  <img src="docs/images/proposal-light.png" alt="待确认科研建议抽屉：逐项差异对比与勾选确认" width="60%">
</p>

## 开发与校验

```sh
npm install
npm run lint
npm run build
node scripts/verify.mjs --no-smoke   # 单元测试
npm run smoke                        # 真实临时 DSH 宿主冒烟测试
npm run matrix                       # 全组件尺寸矩阵与缩略画面检查
npm run demo && npm run demo:check   # 静态只读演示页构建与检查
node scripts/privacy-check.mjs --tree HEAD
```

产品规划见 [docs/scholar-product.md](docs/scholar-product.md)，实施记录见 [docs/PLAN-scholar.md](docs/PLAN-scholar.md)，架构说明见 [ARCHITECTURE.md](ARCHITECTURE.md)。

## 隐私与安全说明

- 个人记录、建议清单与示例数据清单仅保存在本机 `$DSH_HOME/widget-board/` 下。
- 本地材料路径只保存为纯文本并支持复制，插件不会执行或读取路径对应文件。
- 会话读取须指定记录类型、ID 或关键词。文献链接只返回站点和路径。标题、摘要和笔记中仍可能含有私人文字，向会话提供前请核对范围。
- 备份包含材料路径文本，请妥善保存。日历会隐藏包含可识别路径或网址的标题。里程碑和课程事项改用稳定标识，导入旧版日历后首次更新时请检查重复项。
- `scripts/privacy-check.mjs` 扫描文本和预构建包，截图内容需要人工核对。

## 许可与致谢

MIT。本项目基于 [Nwflower/dsh-widget-board](https://github.com/Nwflower/dsh-widget-board)（MIT，Copyright (c) 2026 Nwflower）二次开发，由 Study0915 独立维护，与上游无从属关系。上游项目与第三方依赖的版权、许可声明见 [LICENSE](LICENSE) 与 [THIRD_PARTY.md](THIRD_PARTY.md)。

/**
 * 构建时的数据：用真实宿主的组件库、第一次启动的看板和文档拼装写出演示页的静态数据（D25）。
 *
 * 默认看板不是另写的一份：它由宿主的 `openWorkspace` 在一个全新的目录里第一次启动时铺出来，
 * 快照由宿主的 `workspaceSnapshot` 拼出来，文档由宿主的 `buildDocument` 拼出来。演示宿主只是
 * 把这些结果存成静态文件。
 */
import { createHash } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { WidgetManifest } from '@dsh-scholar-board/contracts'
import { CLIENT_ROUTE } from '@dsh-scholar-board/contracts'
import { gridMetrics, tidyLayout } from '@dsh-scholar-board/model'
import { loadAssets } from '../../../host/src/assets'
import { buildDocument, contentSecurityPolicy, freshNonce } from '../../../host/src/document'
import { loadLibrary } from '../../../host/src/library'
import type { WidgetRecord } from '../../../host/src/library'
import { workspaceSnapshot } from '../../../host/src/snapshot'
import { instanceOf } from '../../../host/src/state'
import { openWorkspace } from '../../../host/src/workspace'
import { DATA_DIR, HOST_DATA_FILE, documentFile } from '../data'
import type { DemoWidget, HostData, UnsupportedWidget } from '../data'

/** 演示页四块看板的标题，按第一次启动的次序：不分语言，中英文界面下都读得通。 */
const BOARD_TITLES = ['Daily Research', 'Study & Projects', 'Utility Tools', 'Gallery'] as const

/**
 * 效率工具看板上演示宿主兑现不了的卡，换成哪个组件：放在同一个盒子里，第一屏的版面不缺一块。
 * 画廊里的这几张直接去掉，其余的卡片按阅读顺序收紧。
 */
const STAND_INS: Readonly<Record<string, readonly string[]>> = {
  weather: ['year-progress'],
  'dsh-balance': ['gauge', 'flip-card'],
  heatmap: ['chart', 'stat'],
  'chore-records': ['stat', 'markdown'],
}

const SCHOLAR_PREVIEW: Readonly<Record<string, { title: string, markdown: string }>> = {
  'research-overview': { title: '科研总览 · 演示', markdown: '### 接下来做什么\n\n- 补一组基线对比\n- 整理下次组会的讨论问题' },
  'meeting-records': { title: '组会记录 · 演示', markdown: '### 最近组会\n\n本次讨论：统一图表的单位和测试口径。' },
  'literature-records': { title: '继续阅读 · 演示', markdown: '### 语义语音传输基线\n\n读到第 3 节，公式 (8)。' },
  // 只读演示用文献组的第二个位置展示标准阅读摘要，不访问订阅或外部标准。
  'paper-feed': { title: '标准阅读 · 演示', markdown: '### 光链路检测与评估\n\n示例工作组 · TS 01.210 · Rel. 18\n\n- **v18.3.0**　待核查\n- **v18.2.0**　§ 5.2 噪声窗口\n\nCR 012 涉及采样间隔，需核对基线配置。' },
  'manuscript-records': { title: '小论文 · 演示', markdown: '### 仿真结果草稿\n\n下一步：补充研究条件与结果说明。' },
  'run-records': { title: '运行记录 · 演示', markdown: '### Baseline · seed 42\n\nPESQ 2.84 / WER 11.2%（合成示例）。' },
  'research-heatmap': { title: '科研活跃 · 演示', markdown: '近 16 周更新频率热力图（在真实宿主内按本地记录实时统计）。' },
  'thesis-records': { title: '毕业论文 · 演示', markdown: '### 章节进度\n\n- 第一章 绪论（已完成）\n- 第二章 信道模型与基线（撰写中）' },
  'topic-records': { title: '研究课题 · 演示', markdown: '### 当前问题\n\n低信噪比下语义保真度与码率的平衡。' },
  'project-records': { title: '横向项目 · 演示', markdown: '### 里程碑\n\n- 原型验收评审（进行中）' },
}

/**
 * 演示页上照样站得住的内置数据源。
 *
 * 这些数据源都由插件自己在宿主上兑现，演示宿主是只读的：一个都不兑现。它们名下的组件自带样例与
 * 兜底渲染，因此演示页上照样画得出来。专为宿主实时采样设计的两张卡不在其中：离了宿主它们就没有
 * 意义（`system-metrics` 与 `session-usage`）。
 */
const DEMO_SUPPORTED_SOURCES = new Set([
  'widget-board:git.diff',
  'widget-board:git.log',
  'widget-board:repo.links',
  'widget-board:markdown.doc',
  'widget-board:sessions.list',
  'widget-board:usage.chart',
  'widget-board:usage.stat',
  'widget-board:capacity.items',
  'widget-board:providers.table',
  'widget-board:runtime.kv',
  'widget-board:board.json',
])

/** 画廊按三列排（D17）；收紧时按三列的栅格算。 */
const GALLERY_METRICS = gridMetrics(1120)

/** 静态文档的语言：运行时握手后按页面的语言改写 `<html lang>`。 */
const DOCUMENT_LANG = 'zh-CN'

/**
 * 把真实宿主放在响应头里的 CSP 放进文档自己的 `<meta>`。
 *
 * 静态托管不能按请求设响应头。策略的文本来自宿主的 `contentSecurityPolicy`，nonce 是这份文档
 * 构建时生成的那一个；`script-src`、`connect-src` 等限制对文档里的脚本照样生效（D3）。
 *
 * @param html - 宿主拼出来的文档。
 * @param nonce - 文档里内联脚本用的 nonce。
 * @returns 带 CSP 的文档。
 */
function withMetaPolicy(html: string, nonce: string): string {
  return html.replace('<head>', `<head>
<meta http-equiv="content-security-policy" content="${contentSecurityPolicy(nonce)}">`)
}

/** 一次构建的位置：`lib` 是 `npm run build` 的产物，`home` 是铺默认看板用的临时目录，`out` 是演示页根。 */
export interface SeedOptions {
  lib: string
  home: string
  out: string
}

/**
 * 一个组件需要演示宿主没有的哪一类东西。
 *
 * 数据源、动作、宿主能力与凭据都由真实宿主上的提供方或服务兑现；演示宿主只读，不兑现其中任何
 * 一类，所以需要它们的组件不进看板与组件库，而不是带着一张读不出数据的卡片出现。自带样例与兜底
 * 渲染的通用卡例外：它们的组件在演示页上照样画得出来。
 *
 * @param manifest - 组件 manifest。
 * @returns 需要的东西；这个组件在演示宿主上能完整工作时是 `undefined`。
 */
function needsOf(manifest: WidgetManifest): UnsupportedWidget['needs'] | undefined {
  if (manifest.source !== undefined && !DEMO_SUPPORTED_SOURCES.has(manifest.source)) return 'source'
  if ((manifest.capabilities?.length ?? 0) > 0) return 'capability'
  if ((manifest.actions?.length ?? 0) > 0) return 'action'
  if ((manifest.credentials?.length ?? 0) > 0) return 'credential'
  return undefined
}

/**
 * 写出 `host.json` 与每份组件文档。
 *
 * @param options - 产物、临时目录与输出目录。
 * @returns 写出的宿主数据。
 */
export async function writeDemoData({ lib, home, out }: SeedOptions): Promise<HostData> {
  const library = await loadLibrary([{ dir: join(lib, 'widgets'), source: 'builtin' }])
  const supported = new Map<string, WidgetRecord>()
  const unsupported: UnsupportedWidget[] = []
  for (const [id, record] of library.records) {
    const needs = needsOf(record.manifest)
    if (needs === undefined) supported.set(id, record)
    else unsupported.push({ id, title: record.manifest.title, needs })
  }
  const skipped = new Set(unsupported.map((entry) => entry.id))
  const entries = library.entries.filter((entry) => !skipped.has(entry.id))

  await rm(home, { recursive: true, force: true })
  // 第一次启动按完整的内置组件库铺：清单里的组件少一个就抛出（D17），演示宿主兑现不了的卡在铺完之后换掉。
  const workspace = await openWorkspace(home, library.records, () => {})
  // 只读演示宿主没有共享记录能力，仍展示四个原布局的演示内容。
  // 这里只处理本次构建生成的工作区，按标记识别科研首页，避免按下标错配。
  const researchHome = workspace.list().find(board => board.taskHome)
  if (researchHome) await workspace.remove(researchHome.id)
  const [daily, study, tools, gallery] = workspace.list()
  if (daily === undefined || study === undefined || tools === undefined || gallery === undefined) throw new Error('第一次启动没有铺出四块看板（D17）')
  await workspace.save(tools.id, (board) => ({
    ...board,
    instances: board.instances.map((instance) => {
      if (!skipped.has(instance.widget)) return instance
      const stand = STAND_INS[instance.widget]?.map((id) => supported.get(id)).find((record) => record !== undefined)
      if (stand === undefined) throw new Error(`精选看板上的 ${instance.widget} 在演示页上没有替身`)
      return instanceOf(stand, board.instances, { layout: instance.layout })
    }),
  }), { layoutChanged: true, event: () => ({ type: 'board' }) })
  // 日常科研与学业项目在只读环境中用明确标为演示的 Markdown 展示科研摘要。
  const markdown = supported.get('markdown')
  if (markdown === undefined) throw new Error('演示组件库缺少 Markdown')
  for (const board of [daily, study]) {
    await workspace.save(board.id, (current) => ({
      ...current,
      instances: current.instances.map((instance) => {
        const preview = SCHOLAR_PREVIEW[instance.widget]
        return preview === undefined ? instance : {
          ...instanceOf(markdown, current.instances, { source: '', layout: instance.layout, props: { title: preview.title } }),
          data: { markdown: preview.markdown },
        }
      }),
    }), { layoutChanged: true, event: () => ({ type: 'board' }) })
  }
  // 日常科研、学业与项目、画廊只保留只读宿主支持的组件。
  for (const board of [daily, study, gallery]) {
    await workspace.save(board.id, (current) => {
      const kept = current.instances.filter((instance) => !skipped.has(instance.widget))
      const layouts = tidyLayout(kept, GALLERY_METRICS)
      return { ...current, instances: kept.map((instance) => ({ ...instance, layout: layouts[instance.id] ?? instance.layout })) }
    }, { layoutChanged: true, event: () => ({ type: 'board' }) })
  }
  for (const [index, board] of workspace.list().entries()) {
    const title = BOARD_TITLES[index]
    if (title !== undefined) await workspace.rename(board.id, title)
  }
  await workspace.setActive(tools.id)
  const snapshot = workspaceSnapshot({ records: supported, entries, workspace, grants: { all: () => [] } })

  const widgets: Record<string, DemoWidget> = {}
  for (const [id, record] of supported) widgets[id] = { hash: record.hash, manifest: record.manifest }
  const seed = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex').slice(0, 16)
  const data: HostData = { seed, snapshot, widgets, unsupported }

  const assets = await loadAssets(join(lib, 'runtime'))
  await rm(join(out, DATA_DIR), { recursive: true, force: true })
  await rm(join(out, CLIENT_ROUTE), { recursive: true, force: true })
  await mkdir(join(out, DATA_DIR), { recursive: true })
  for (const record of supported.values()) {
    const file = join(out, documentFile(record.hash))
    await mkdir(dirname(file), { recursive: true })
    const nonce = freshNonce()
    await writeFile(file, withMetaPolicy(buildDocument(record, assets, nonce, { lang: DOCUMENT_LANG }), nonce))
  }
  await writeFile(join(out, HOST_DATA_FILE), JSON.stringify(data))
  return data
}

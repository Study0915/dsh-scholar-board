/**
 * 科研工作台（D37）和四块原布局（D17）：面向日常科研的「日常科研」、面向学位与项目的「学业与项目」、
 * 精选效率卡片的「效率工具」与按类别排开的「组件画廊」。
 *
 * 工作台的任务清单来自共享契约。所有科研记录从空白开始。
 * 画廊把每个内置组件各铺一张，按类别分行，同一行的卡片同高。清单里的组件不在内置组件库里时
 * 抛出，不静默少铺（D11）。
 */
import { randomUUID } from 'node:crypto'
import { TASK_GROUPS } from '@dsh-scholar-board/contracts'
import type { Arrangement, Board, BoardInstance, CardLayout } from '@dsh-scholar-board/contracts'
import { POSITION_STEP_REM } from '@dsh-scholar-board/model'
import type { WidgetRecord } from './library'
import { defaultBoxOf, emptyBoard, instanceOf, withGroupAdded } from './state'

/** 日常科研看板的标题（冷启动默认选中）。 */
export const DAILY_BOARD_TITLE = '日常科研'

/** 学业与项目看板的标题。 */
export const STUDY_BOARD_TITLE = '学业与项目'

/** 效率工具看板的标题。 */
export const TOOLS_BOARD_TITLE = '效率工具'

/** 画廊看板的标题。 */
export const GALLERY_BOARD_TITLE = '组件画廊'

/** 兼容导出别名：保留旧常量名供引用方读取。 */
export const SCHOLAR_BOARD_TITLE = DAILY_BOARD_TITLE
export const MY_BOARD_TITLE = TOOLS_BOARD_TITLE

/**
 * 一张卡写进看板时带的内容；没写的项保持组件自己的默认。
 *
 * `source` 只在要改绑定时写：省略表示沿用组件声明的默认数据源，空串表示显式解绑——卡片只有种子
 * 写进去的那份内容，不去读、也不订阅任何源。
 */
interface CardContent {
  props?: Record<string, unknown>
  data?: unknown
  source?: string
}

/** 看板清单中的一个位置：一张卡，或一组正反两面的翻面卡（D19）；组卡的两面可各写一份内容。 */
type BoardEntry =
  | ({ widget: string, layout: CardLayout } & CardContent)
  | { group: { front: string, back: string }, layout: CardLayout, frontContent?: CardContent, backContent?: CardContent }

/** 「日常科研」：冷启动完全空白，不预填示例数据。 */
const DAILY_BOARD: readonly BoardEntry[] = [
  { widget: 'research-overview', layout: { x: 0, y: 0, w: 2, h: 22 } },
  { widget: 'manuscript-records', layout: { x: 2, y: 0, w: 1, h: 22 } },
  { widget: 'literature-records', layout: { x: 0, y: 24, w: 2, h: 22 } },
  { widget: 'paper-feed', layout: { x: 2, y: 24, w: 1, h: 22 } },
  { widget: 'run-records', layout: { x: 0, y: 48, w: 2, h: 22 } },
  { widget: 'meeting-records', layout: { x: 2, y: 48, w: 1, h: 22 } },
  { widget: 'research-heatmap', layout: { x: 0, y: 72, w: 2, h: 16 } },
  { widget: 'action-items', layout: { x: 2, y: 72, w: 1, h: 16 } },
]

/** 「学业与项目」：学位论文、研究课题、实验方案、横向项目、课程与成员目录。 */
const STUDY_BOARD: readonly BoardEntry[] = [
  { widget: 'thesis-records', layout: { x: 0, y: 0, w: 2, h: 22 } },
  { widget: 'topic-records', layout: { x: 2, y: 0, w: 1, h: 22 } },
  { widget: 'research-records', layout: { x: 0, y: 24, w: 1, h: 22 } },
  { widget: 'project-records', layout: { x: 1, y: 24, w: 2, h: 22 } },
  { widget: 'course-records', layout: { x: 0, y: 48, w: 2, h: 20 } },
  { widget: 'member-records', layout: { x: 2, y: 48, w: 1, h: 20 } },
]

/**
 * 「效率工具」：精选 Nwflower 卡片、其他事务与公开学术站点导航。
 *
 * 宽屏四列时热力图落到第一行右端；三列窗口下前三行卡片不被推乱，热力图落到第三列下方。
 */
const TOOLS_BOARD: readonly BoardEntry[] = [
  { widget: 'board-hero', layout: { x: 0, y: 0, w: 2, h: 18 } },
  { widget: 'weather', layout: { x: 2, y: 0, w: 1, h: 18 } },
  { widget: 'pomodoro', layout: { x: 0, y: 20, w: 1, h: 14 } },
  { widget: 'todo', layout: { x: 1, y: 20, w: 1, h: 14 } },
  { widget: 'clock', layout: { x: 2, y: 20, w: 1, h: 14 } },
  { group: { front: 'calendar', back: 'fortune' }, layout: { x: 0, y: 36, w: 2, h: 22 } },
  { widget: 'dsh-balance', layout: { x: 2, y: 36, w: 1, h: 22 } },
  { widget: 'chore-records', layout: { x: 0, y: 60, w: 1, h: 16 } },
  {
    widget: 'links',
    layout: { x: 1, y: 60, w: 2, h: 16 },
    source: '',
    props: { title: '学术入口', kicker: '导航' },
    data: {
      items: [
        { title: 'arXiv', url: 'https://arxiv.org', note: '预印本主站' },
        { title: 'arXiv · eess.SP', url: 'https://arxiv.org/list/eess.SP/recent', note: '信号处理新稿' },
        { title: 'arXiv · physics.optics', url: 'https://arxiv.org/list/physics.optics/recent', note: '光学新稿' },
        { title: 'Optica Publishing', url: 'https://opg.optica.org', note: 'Optica 期刊主页' },
        { title: 'IEEE Xplore', url: 'https://ieeexplore.ieee.org', note: '电气电子文献' },
      ],
    },
  },
  { widget: 'heatmap', layout: { x: 3, y: 0, w: 1, h: 18 } },
]

/** 画廊按三列排：1440 宽的窗口加侧栏只有三列，更宽时右边留空，也比三列窗口里卡片被推乱好。 */
const GALLERY_COLUMNS = 3

/** 画廊的类别，按显示的先后；每个类别里的组件也按这里的先后，相邻的几个正好排满一行。 */
const GALLERY_CATEGORIES: readonly { title: string, widgets: readonly string[] }[] = [
  { title: '数据展示', widgets: ['stat', 'gauge', 'progress', 'chart', 'heatmap', 'session-usage', 'table', 'kv', 'list', 'timeline', 'image', 'markdown', 'json', 'diff', 'dsh-balance', 'github-issues', 'paper-feed', 'meeting-records', 'action-items', 'manuscript-records', 'literature-records', 'standard-records', 'research-records', 'run-records', 'run-comparison', 'thesis-records', 'project-records', 'member-records', 'course-records', 'chore-records', 'topic-records', 'research-overview', 'research-heatmap'] },
  { title: '工具', widgets: ['board-hero', 'clock', 'calendar', 'fortune', 'year-progress', 'weather', 'pomodoro', 'todo', 'links', 'countdown', 'light-switch'] },
  { title: '动效模板', widgets: ['flip-card', 'holographic-card', 'magnetic-card'] },
]

/** 没有列进任何类别的内置组件放在最后，按 id 排。 */
const OTHER_CATEGORY = '其他'

/** 画廊里需要写入内容的卡：表格与键值不露出样例故障态。 */
const GALLERY_CONTENT: Readonly<Record<string, CardContent>> = {
  table: {
    data: {
      columns: [
        { key: 'name', label: '服务' },
        { key: 'state', label: '状态' },
        { key: 'latency', label: '延迟', align: 'right' },
      ],
      rows: [
        { name: '宿主', state: '在线', latency: '12 ms' },
        { name: '组件库', state: '在线', latency: '4 ms' },
        { name: '事件推送', state: '在线', latency: '8 ms' },
        { name: '数据源', state: '就绪', latency: '21 ms' },
      ],
    },
  },
  kv: {
    data: {
      items: [
        { key: '插件', value: 'dsh-scholar-board', note: '学术组件看板' },
        { key: '宿主', value: 'DeepSeek Harness' },
        { key: '看板', value: 4, note: '日常科研 · 学业与项目 · 效率工具 · 组件画廊' },
        { key: '来源', value: '内置 · 用户 · 插件' },
      ],
    },
  },
}

/** 画廊里相邻两行之间留的纵向空隙，落在 2rem 的位置档上（D16）。 */
const ROW_GAP_REM = POSITION_STEP_REM

function builtinRecord(records: Map<string, WidgetRecord>, id: string): WidgetRecord {
  const record = records.get(id)
  if (record === undefined || record.source !== 'builtin') {
    throw new Error(`默认看板的清单里有内置组件 ${id}，但内置组件库里没有它（D17）`)
  }
  return record
}

function cardOf(record: WidgetRecord, layout: CardLayout, content: CardContent): BoardInstance {
  const source = content.source ?? record.manifest.source
  const instance = instanceOf(record, [], {
    ...(source === undefined ? {} : { source }),
    ...(content.props === undefined ? {} : { props: content.props }),
    layout,
  })
  return content.data === undefined ? instance : { ...instance, data: content.data }
}

function alignedArrangementOf(instances: readonly BoardInstance[]): Arrangement {
  const order: string[] = []
  const boxes: Record<string, { w: number, h: number }> = {}
  for (const instance of instances) {
    const id = instance.group === undefined || instance.group.side === 'front' ? instance.id : undefined
    if (id === undefined || order.includes(id)) continue
    order.push(id)
    boxes[id] = { w: instance.layout.w, h: instance.layout.h }
  }
  return { mode: 'aligned', aligned: { order, boxes } }
}

function withContent(instance: BoardInstance, content: CardContent = {}): BoardInstance {
  return {
    ...instance,
    ...(content.source === undefined ? {} : { source: content.source }),
    ...(content.props === undefined ? {} : { props: content.props }),
    ...(content.data === undefined ? {} : { data: content.data }),
  }
}

function boardOf(title: string, records: Map<string, WidgetRecord>, entries: readonly BoardEntry[]): Board {
  const instances: BoardInstance[] = []
  for (const entry of entries) {
    if ('group' in entry) {
      const front = builtinRecord(records, entry.group.front)
      const back = builtinRecord(records, entry.group.back)
      const [frontInstance, backInstance] = withGroupAdded(emptyBoard(title), front, back, { layout: entry.layout }).board.instances as [BoardInstance, BoardInstance]
      instances.push(withContent(frontInstance, entry.frontContent), withContent(backInstance, entry.backContent))
    } else {
      instances.push(cardOf(builtinRecord(records, entry.widget), entry.layout, entry))
    }
  }
  return { ...emptyBoard(title), instances, arrangement: alignedArrangementOf(instances) }
}

function galleryBoard(records: Map<string, WidgetRecord>): Board {
  const listed = new Set(GALLERY_CATEGORIES.flatMap((category) => category.widgets))
  const others = [...records.values()]
    .filter((record) => record.source === 'builtin' && !listed.has(record.manifest.id))
    .map((record) => record.manifest.id)
    .sort((left, right) => left.localeCompare(right))
  const categories = others.length === 0 ? GALLERY_CATEGORIES : [...GALLERY_CATEGORIES, { title: OTHER_CATEGORY, widgets: others }]
  const instances: BoardInstance[] = []
  let y = 0
  for (const category of categories) {
    let row: { record: WidgetRecord, x: number, w: number, h: number }[] = []
    let column = 0
    const flush = (): void => {
      if (row.length === 0) return
      const height = Math.max(...row.map((cell) => cell.h))
      for (const cell of row) {
        const id = cell.record.manifest.id
        instances.push(cardOf(cell.record, { x: cell.x, y, w: cell.w, h: height }, GALLERY_CONTENT[id] ?? {}))
      }
      y += height + ROW_GAP_REM
      row = []
      column = 0
    }
    for (const id of category.widgets) {
      const record = builtinRecord(records, id)
      const box = defaultBoxOf(record)
      const w = Math.min(box.w, GALLERY_COLUMNS)
      if (column + w > GALLERY_COLUMNS) flush()
      row.push({ record, x: column, w, h: box.h })
      column += w
    }
    flush()
  }
  return { ...emptyBoard(GALLERY_BOARD_TITLE), instances, arrangement: alignedArrangementOf(instances) }
}

/**
 * 默认看板：第一次启动排第一的「日常科研」。看板被删光时补上这一块（D21）。
 */
export function defaultBoard(records: Map<string, WidgetRecord>): Board {
  return boardOf(DAILY_BOARD_TITLE, records, DAILY_BOARD)
}

/**
 * 第一次启动的四块看板：日常科研、学业与项目、效率工具、组件画廊。
 */
export function seedBoards(records: Map<string, WidgetRecord>): [Board, Board, Board, Board] {
  return [
    defaultBoard(records),
    boardOf(STUDY_BOARD_TITLE, records, STUDY_BOARD),
    boardOf(TOOLS_BOARD_TITLE, records, TOOLS_BOARD),
    galleryBoard(records),
  ]
}

export function taskInstances(records: Map<string, WidgetRecord>, task: typeof TASK_GROUPS[number], layout: CardLayout): BoardInstance[] {
  const id = randomUUID()
  return task.widgets.map((widget, index) => ({
    ...cardOf(builtinRecord(records, widget), layout, {}),
    group: { id, template: 'tabs', side: index === 0 ? 'front' : 'back' },
  }))
}

export function taskBoard(records: Map<string, WidgetRecord>): Board {
  const instances = TASK_GROUPS.flatMap((task, index) => taskInstances(records, task, {
    x: index % 2, y: Math.floor(index / 2) * 28, w: 1, h: index < 4 ? 26 : 22,
  }))
  return { ...emptyBoard('科研工作台'), taskHome: true, instances, arrangement: alignedArrangementOf(instances) }
}

/**
 * 第一次启动的四块看板（D17）：清单的顺序与位置、确定性，以及写入的内容通过组件自己的 schema。
 */
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Board, BoardInstance, CardLayout } from '@dsh-scholar-board/contracts'
import { gridMetrics, isCardLayout, resolveLayout } from '@dsh-scholar-board/model'
import {
  DAILY_BOARD_TITLE,
  GALLERY_BOARD_TITLE,
  STUDY_BOARD_TITLE,
  TOOLS_BOARD_TITLE,
  seedBoards,
} from '../src/default-boards'
import { loadLibrary } from '../src/library'
import type { WidgetRecord } from '../src/library'
import { dataError, propsError } from '../src/schema'

const WIDGETS = fileURLToPath(new URL('../../widgets', import.meta.url))

let records: Map<string, WidgetRecord>

beforeAll(async () => {
  records = (await loadLibrary([{ dir: WIDGETS, source: 'builtin' }])).records
})

const widgetsOf = (board: Board): string[] => board.instances.map((instance) => instance.widget)

const shapeOf = (board: Board): unknown => ({
  title: board.title,
  instances: board.instances.map(({ id: _id, group, ...rest }) => ({ ...rest, group: group === undefined ? undefined : { ...group, id: '' } })),
})

function assertCleanRows(board: Board): BoardInstance[] {
  const cards = board.instances.filter((instance) => instance.group?.side !== 'back')
  const rows = Map.groupBy(cards, (instance) => instance.layout.y)
  for (const row of rows.values()) expect(new Set(row.map((instance) => instance.layout.h)).size).toBe(1)
  for (const [index, first] of cards.entries()) {
    for (const second of cards.slice(index + 1)) {
      const apart = first.layout.x + first.layout.w <= second.layout.x || second.layout.x + second.layout.w <= first.layout.x
        || first.layout.y + first.layout.h <= second.layout.y || second.layout.y + second.layout.h <= first.layout.y
      expect(apart, `${first.widget} 与 ${second.widget} 重叠`).toBe(true)
    }
  }
  return cards
}

describe('第一次启动的四块看板', () => {
  it('四块：日常科研、学业与项目、效率工具、组件画廊', () => {
    const [daily, study, tools, gallery] = seedBoards(records)
    expect(daily.title).toBe(DAILY_BOARD_TITLE)
    expect(study.title).toBe(STUDY_BOARD_TITLE)
    expect(tools.title).toBe(TOOLS_BOARD_TITLE)
    expect(gallery.title).toBe(GALLERY_BOARD_TITLE)
    expect(new Set([daily.id, study.id, tools.id, gallery.id]).size).toBe(4)
  })

  it('「日常科研」按高频工作流铺卡且记录保持空白', () => {
    const [daily] = seedBoards(records)
    expect(widgetsOf(daily)).toEqual([
      'research-overview', 'manuscript-records',
      'literature-records', 'paper-feed',
      'run-records', 'meeting-records',
      'research-heatmap', 'action-items',
    ])
    const cards = assertCleanRows(daily)
    const placed = resolveLayout(cards.map((instance) => ({ id: instance.id, layout: instance.layout })), gridMetrics(1120)).layouts
    for (const instance of cards) expect(placed[instance.id]?.y, `${instance.widget} 在三列里被推开`).toBe(instance.layout.y)
    const academic = daily.instances.filter((instance) => instance.source === 'widget-board:records')
    expect(academic).toHaveLength(7)
    for (const instance of academic) expect(instance.data).toBeNull()
    const feed = daily.instances.find((instance) => instance.widget === 'paper-feed')
    expect(feed?.source).toBe(records.get('paper-feed')?.manifest.source)
  })

  it('「学业与项目」包含论文、课题、研究、项目、课程与成员卡且三列整齐', () => {
    const [, study] = seedBoards(records)
    expect(widgetsOf(study)).toEqual([
      'thesis-records', 'topic-records',
      'research-records', 'project-records',
      'course-records', 'member-records',
    ])
    const cards = assertCleanRows(study)
    const placed = resolveLayout(cards.map((instance) => ({ id: instance.id, layout: instance.layout })), gridMetrics(1120)).layouts
    for (const instance of cards) expect(placed[instance.id]?.y, `${instance.widget} 在三列里被推开`).toBe(instance.layout.y)
  })

  it('「效率工具」保留翻面日历组、事务与公开学术入口，第四列热力图在三列时落到底部', () => {
    const [, , tools] = seedBoards(records)
    expect(widgetsOf(tools)).toEqual([
      'board-hero', 'weather', 'pomodoro', 'todo', 'clock', 'calendar', 'fortune', 'dsh-balance', 'chore-records', 'links', 'heatmap',
    ])
    const cards = assertCleanRows(tools)
    const [front, back] = tools.instances.filter((instance) => instance.group !== undefined)
    expect(front?.widget).toBe('calendar')
    expect(back?.widget).toBe('fortune')
    expect(front?.group?.id).toBe(back?.group?.id)
    const placed = resolveLayout(cards.map((instance) => ({ id: instance.id, layout: instance.layout })), gridMetrics(1120)).layouts
    for (const instance of cards.filter((card) => card.layout.x + card.layout.w <= 3)) {
      expect(placed[instance.id]?.y, `${instance.widget} 在三列里被推开`).toBe(instance.layout.y)
    }
    for (const instance of cards.filter((card) => card.layout.x === 3)) {
      expect((placed[instance.id] as CardLayout).y).toBeGreaterThanOrEqual(20)
    }
    const unbound = tools.instances.filter((instance) => instance.source === '')
    expect(unbound.map((instance) => instance.widget)).toEqual(['links'])
    const links = tools.instances.find((instance) => instance.widget === 'links')
    const items = (links?.data as { items: { title: string, url: string }[] }).items
    expect(items).toHaveLength(5)
    for (const item of items) expect(new URL(item.url).protocol).toBe('https:')
  })

  it('画廊把每个内置组件各铺一张，类别的次序固定', () => {
    const [, , , gallery] = seedBoards(records)
    const builtin = [...records.values()].filter((record) => record.source === 'builtin').map((record) => record.manifest.id)
    expect(widgetsOf(gallery).sort()).toEqual([...builtin].sort())
    expect(widgetsOf(gallery)).toEqual([
      'stat', 'gauge', 'progress', 'chart', 'heatmap', 'session-usage', 'table', 'kv', 'list', 'timeline', 'image', 'markdown', 'json', 'diff', 'dsh-balance', 'github-issues', 'paper-feed', 'meeting-records', 'action-items', 'manuscript-records', 'literature-records', 'standard-records', 'research-records', 'run-records', 'run-comparison', 'thesis-records', 'project-records', 'member-records', 'course-records', 'chore-records', 'topic-records', 'research-overview', 'research-heatmap',
      'board-hero', 'clock', 'calendar', 'fortune', 'year-progress', 'weather', 'pomodoro', 'todo', 'links', 'countdown', 'light-switch',
      'flip-card', 'holographic-card', 'magnetic-card', 'campus', 'system-metrics',
    ])
    const cards = assertCleanRows(gallery)
    for (const instance of cards) {
      expect(instance.layout.x + instance.layout.w).toBeLessThanOrEqual(3)
      expect(isCardLayout(instance.layout)).toBe(true)
    }
    const table = gallery.instances.find((instance) => instance.widget === 'table')
    const kv = gallery.instances.find((instance) => instance.widget === 'kv')
    expect((table?.data as { rows: unknown[] }).rows).toHaveLength(4)
    expect((kv?.data as { items: unknown[] }).items).toHaveLength(4)
    const weather = gallery.instances.find((instance) => instance.widget === 'weather')
    expect(weather?.source).toBe(records.get('weather')?.manifest.source)
  })

  it('写入的 props 与 data 都通过组件自己的 schema 且生成结果确定', () => {
    const first = seedBoards(records)
    const second = seedBoards(records)
    for (const board of first) {
      for (const instance of board.instances) {
        const record = records.get(instance.widget) as WidgetRecord
        expect(instance.hash).toBe(record.hash)
        expect(propsError(record.manifest.props, instance.props), instance.widget).toBeUndefined()
        if (instance.data !== null) expect(dataError(record.manifest.data, instance.data), instance.widget).toBeUndefined()
      }
    }
    expect(first.map(shapeOf)).toEqual(second.map(shapeOf))
  })

  it('用户与插件来源组件不铺卡，新增内置组件落在画廊末尾，缺少清单组件直接报错', () => {
    const extra: WidgetRecord = { ...(records.get('stat') as WidgetRecord), source: 'user', manifest: { ...(records.get('stat') as WidgetRecord).manifest, id: 'mine-extra' } }
    const [, , , gallery] = seedBoards(new Map([...records, ['mine-extra', extra]]))
    expect(widgetsOf(gallery)).not.toContain('mine-extra')

    const partial = new Map(records)
    partial.delete('heatmap')
    expect(() => seedBoards(partial)).toThrow(/heatmap/)

    const added: WidgetRecord = { ...(records.get('stat') as WidgetRecord), manifest: { ...(records.get('stat') as WidgetRecord).manifest, id: 'zeta' } }
    const [, , , galleryAdded] = seedBoards(new Map([...records, ['zeta', added]]))
    expect(widgetsOf(galleryAdded).at(-1)).toBe('zeta')
  })
})

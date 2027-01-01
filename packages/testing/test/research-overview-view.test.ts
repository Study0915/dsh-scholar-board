/**
 * 科研总览的判定：三组记录各挑哪些、怎么排，期限怎么读。
 *
 * `overview-model.js` 同时以经典脚本内联进组件文档；这里按副作用模块载入同一份文件。
 */
import { describe, expect, it } from 'vitest'
import '../../widgets/research-overview/overview-model.js'

interface Sections {
  rows: Array<Record<string, unknown>>
  total: number
  more: number
}

interface OverviewModel {
  dateText(record: unknown): string
  dueText(record: unknown): string
  localDeadline(due: unknown): string
  dueTone(record: unknown, now?: number): string
  todayRows(records: unknown[], now: number, limit: number, filter?: string, selectedDay?: string): Sections & {
    counts: Record<string, number>
    days: Map<string, { date: Date, items: Array<Record<string, unknown>> }>
    selected: string | null
    progress: { done: number, total: number }
  }
  actionRows(records: unknown, now?: number, limit?: number): Sections
  meetingRows(records: unknown, limit?: number): Sections
  manuscriptRows(records: unknown, now?: number, limit?: number): Sections
  nextDeadline(records: unknown[], now: number): Record<string, unknown> | undefined
  stageKey(stage: unknown): string
}

const model = (globalThis as unknown as { Overview: OverviewModel }).Overview

describe('近期行动项', () => {
  const now = Date.parse('2026-11-11T04:00:00.000Z')
  const rows = [
    { id: 'later', kind: 'action', title: '稍后', status: 'todo', due: { kind: 'date', date: '2026-11-20', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-11-10T00:00:00.000Z' },
    { id: 'soon', kind: 'action', title: '先做', status: 'doing', due: { kind: 'date', date: '2026-11-12', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-11-09T00:00:00.000Z' },
    { id: 'nodue', kind: 'action', title: '无期限', status: 'blocked', updatedAt: '2026-11-08T00:00:00.000Z' },
    { id: 'done', kind: 'action', title: '已完成', status: 'done', updatedAt: '2026-11-07T00:00:00.000Z' },
    { id: 'cancelled', kind: 'action', title: '已取消', status: 'cancelled', updatedAt: '2026-11-06T00:00:00.000Z' },
    { id: 'archived', kind: 'action', title: '归档', status: 'todo', archived: true, updatedAt: '2026-11-05T00:00:00.000Z' },
    { id: 'trashed', kind: 'action', title: '回收站', status: 'todo', deletedAt: '2026-11-04T00:00:00.000Z', updatedAt: '2026-11-04T00:00:00.000Z' },
    { id: 'meeting', kind: 'meeting', title: '组会', updatedAt: '2026-11-03T00:00:00.000Z' },
  ]

  it('今天按逾期、到期、受阻、未排期展示，未来事项保留在全部行动', () => {
    const daily = model.todayRows([...rows,
      { id: 'past', kind: 'action', status: 'doing', due: { kind: 'date', date: '2026-11-10', timeZone: 'Asia/Shanghai' } },
      { id: 'today', kind: 'action', status: 'todo', due: { kind: 'date', date: '2026-11-11', timeZone: 'Asia/Shanghai' } },
      { id: 'new', kind: 'action', status: 'todo' },
    ], now, 4)
    expect(daily.rows.map(row => row.id)).toEqual(['past', 'today', 'nodue', 'new'])
    expect(daily.total).toBe(4)
  })

  it('逾期受阻可以按任一条件找到，总数不重复，展开后仍保留筛选范围', () => {
    const records = [...rows,
      { id: 'past', kind: 'action', status: 'blocked', due: { kind: 'date', date: '2026-11-10', timeZone: 'Asia/Shanghai' } },
      { id: 'new', kind: 'action', status: 'todo' },
    ]
    const first = model.todayRows(records, now, 1, 'blocked')
    expect(first.counts).toEqual({ all: 3, overdue: 1, today: 0, blocked: 2, unscheduled: 1 })
    expect(first.more).toBe(1)
    expect(model.todayRows(records, now, 10, 'blocked').rows.map(item => item.id)).toEqual(['past', 'nodue'])
    expect(model.todayRows(records, now, 10, 'unscheduled').rows.map(item => item.id)).toEqual(['new'])
  })

  it('只挑待办、进行中与受阻，按期限从早到晚，没期限的在后', () => {
    const result = model.actionRows(rows, now, 5)
    expect(result.rows.map((row) => row.id)).toEqual(['soon', 'later', 'nodue'])
    expect(result.total).toBe(3)
    expect(result.more).toBe(0)
  })

  it('七天周历跨年保留纯日期的原始日期，时刻按本机日期统计', () => {
    const start = new Date(2026, 11, 31, 23, 59).getTime()
    const timed = new Date(2027, 0, 1, 0, 1)
    const entries = [
      { ...rows[0], due: { kind: 'date', date: '2027-01-01', timeZone: 'Pacific/Honolulu' } },
      { ...rows[1], due: { kind: 'instant', at: timed.toISOString(), timeZone: 'Asia/Tokyo' } },
    ]
    const selected = model.todayRows(entries, start, 1, 'blocked', '2027-01-01')
    expect(model.localDeadline(entries[0]?.due)).toBe('2027-01-01')
    expect(model.localDeadline(entries[1]?.due)).toBe('2027-01-01 00:01')
    expect(model.todayRows(entries.slice(1), start, 1).counts.today).toBe(0)
    expect(model.todayRows(entries.slice(1), timed.getTime(), 1).counts.today).toBe(1)
    expect([...selected.days.keys()]).toEqual(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06'])
    expect(selected.days.get('2027-01-01')?.items).toHaveLength(2)
    expect(selected.selected).toBe('2027-01-01')
    expect(selected.total).toBe(2)
    expect(selected.more).toBe(1)
    expect(model.todayRows(entries, start, 6, 'all', '2027-01-02').rows).toEqual([])
    expect(model.todayRows(entries, start, 6, 'all', '2026-12-30').selected).toBeNull()
  })

  it('进度使用全部有效行动的最新修订，与当前筛选无关，完成后移除日期标记', () => {
    const start = new Date(2026, 10, 11, 12).getTime()
    const open = model.todayRows(rows, start, 5, 'unscheduled')
    expect(open.progress).toEqual({ done: 1, total: 4 })
    expect(open.days.get('2026-11-12')?.items.map(item => item.id)).toEqual(['soon'])
    const finished = model.todayRows([...rows, { ...rows[1], revision: 2, status: 'done' }], start, 5, 'all', '2026-11-12')
    expect(finished.progress).toEqual({ done: 2, total: 4 })
    expect(finished.days.get('2026-11-12')?.items).toEqual([])
    expect(finished.total).toBe(0)
    expect(model.todayRows([], start, 5).progress).toEqual({ done: 0, total: 0 })
  })

  it('超过条数时给出还有几项', () => {
    const result = model.actionRows(rows, now, 1)
    expect(result.rows).toHaveLength(1)
    expect(result.total).toBe(3)
    expect(result.more).toBe(2)
  })

  it('逾期与今天优先，重复记录采用较新的修订', () => {
    const result = model.actionRows([
      ...rows,
      { ...rows[0], revision: 2 },
      { ...rows[0], revision: 3, status: 'done' },
      { ...rows[0], id: 'today', due: { kind: 'date', date: '2026-11-11', timeZone: 'Asia/Shanghai' } },
      { ...rows[0], id: 'old', due: { kind: 'date', date: '2026-11-09', timeZone: 'Asia/Shanghai' } },
    ], now, 3)
    expect(result.rows.map(row => row.id)).toEqual(['old', 'today', 'soon'])
    expect(result.more).toBe(1)
  })
})

describe('最近组会与活跃稿件', () => {
  const now = Date.parse('2026-11-11T04:00:00.000Z')
  const meetings = [
    { id: 'old', kind: 'meeting', title: '旧', date: { kind: 'date', date: '2026-10-01', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-10-01T00:00:00.000Z' },
    { id: 'new', kind: 'meeting', title: '新', date: { kind: 'date', date: '2026-11-06', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-11-06T00:00:00.000Z' },
    { id: 'archived', kind: 'meeting', title: '归档', archived: true, updatedAt: '2026-11-07T00:00:00.000Z' },
  ]
  const manuscripts = [
    { id: 'writing', kind: 'manuscript', title: '写作中', stage: 'writing', due: { kind: 'date', date: '2026-12-01', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-11-01T00:00:00.000Z' },
    { id: 'experiment', kind: 'manuscript', title: '实验中', stage: 'experiment', due: { kind: 'date', date: '2026-11-20', timeZone: 'Asia/Shanghai' }, updatedAt: '2026-11-02T00:00:00.000Z' },
    { id: 'accepted', kind: 'manuscript', title: '已接收', stage: 'accepted', updatedAt: '2026-11-03T00:00:00.000Z' },
  ]

  it('组会按日期从新到旧，归档不出现在最近里', () => {
    const result = model.meetingRows(meetings, 3)
    expect(result.rows.map((row) => row.id)).toEqual(['new', 'old'])
  })

  it('活跃稿件不含已接收与阶段归档，按期限从早到晚', () => {
    const result = model.manuscriptRows(manuscripts, now, 4)
    expect(result.rows.map((row) => row.id)).toEqual(['experiment', 'writing'])
    expect(model.stageKey('internal-review')).toBe('stageInternalReview')
  })

  it('最近稿件期限优先尚未到期的稿件，无日期时省略', () => {
    const past = { ...manuscripts[0], id: 'past', due: { kind: 'date', date: '2026-11-09', timeZone: 'Asia/Shanghai' } }
    expect(model.nextDeadline([past, ...manuscripts], now)?.id).toBe('experiment')
    expect(model.nextDeadline([past, manuscripts[2]], now)?.id).toBe('past')
    expect(model.nextDeadline([manuscripts[2]], now)).toBeUndefined()
  })
})

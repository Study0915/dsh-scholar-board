/**
 * 组会记录卡的判定：日期、摘要、回收倒计时、视图过滤与材料地址。
 *
 * `records-model.js` 同时以经典脚本内联进组件文档；这里按副作用模块载入同一份文件，读到的是卡片
 * 真正在用的判定，不是另写一份样例。
 */
import { describe, expect, it } from 'vitest'
import '../../widgets/meeting-records/records-model.js'

type Groups = Record<string, Array<{ id: string, group: string, text: string }>>

interface RecordModel {
  reviewRows(actions: unknown[], questions: Array<{ id: string, text: string }>): Groups
  agendaOf(meeting: unknown, groups: Groups, picked: Set<string>, labels: Record<string, string>): {
    count: number
    prefill: { derivedFrom: string, related: unknown[], topics: string }
  }
  dateText(record: unknown): string
  calendarOf(record: unknown, zh: boolean): { iso: string, day: string, month: string, weekday: string } | null
  snippetOf(record: unknown): string
  daysLeft(record: unknown, now?: number): number | null
  viewRows(records: unknown, view: string): Array<Record<string, unknown>>
  materialValid(url: unknown, title: unknown): boolean
  dateValue(text: unknown, timeZone?: string): unknown
  fill(text: string, values: Record<string, unknown>): string
  outlineOf(form: unknown, actions: unknown, headings: unknown): string
}

const model = (globalThis as unknown as { MeetingRecords: RecordModel }).MeetingRecords

/** 一条组会。 */
function meeting(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'm1',
    kind: 'meeting',
    title: '第 3 次组会',
    date: { kind: 'date', date: '2026-11-10', timeZone: 'Asia/Shanghai' },
    feedback: '补充一个基线对比',
    updatedAt: '2026-11-10T08:00:00.000Z',
    archived: false,
    ...overrides,
  }
}

describe('进度回顾与下次提纲', () => {
  const labels = { done: '已完成', blocked: '受阻', questions: '未决问题' }

  it('只带入勾选的有效项和当前状态的说明，保留原组会和行动来源', () => {
    const groups = model.reviewRows([
      { id: 'a1', status: 'done', title: '评估', doneNote: '已验证\n结果稳定', blockedNote: '已解决' },
      { id: 'a2', status: 'blocked', title: '训练', blockedNote: '等待数据' },
      { id: 'a3', status: 'done', title: '未选择' },
      { id: 'a4', status: 'cancelled', title: '已取消' },
      { id: 'a5', status: 'done', title: '已回收', deletedAt: '2026-11-10' },
    ], [{ id: '1', text: '对照组？' }, { id: '2', text: '对照组？' }])
    const picked = new Set(['a1', 'a2', 'a4', 'a5', groups.questions![0]!.id])
    expect(model.agendaOf(meeting(), groups, picked, labels)).toEqual({
      count: 3,
      prefill: {
        derivedFrom: 'm1',
        related: [{ kind: 'meeting', id: 'm1' }, { kind: 'action', id: 'a1' }, { kind: 'action', id: 'a2' }],
        topics: '【已完成】评估 · 已验证\n结果稳定\n【受阻】训练 · 等待数据\n【未决问题】对照组？',
      },
    })
  })

  it('首次进入和已选问题发生变化时，不自动勾选新内容', () => {
    const before = model.reviewRows([], [{ id: '1', text: '原始问题' }])
    const after = model.reviewRows([], [{ id: '1', text: '新增问题' }])
    expect(model.agendaOf(meeting(), before, new Set(), labels).count).toBe(0)
    expect(model.agendaOf(meeting(), after, new Set([before.questions![0]!.id]), labels).prefill.topics).toBe('')
  })
})

describe('日期与摘要', () => {
  it('会议日历保留日期和中英文星期，缺失或无效的日期不填数字', () => {
    const row = meeting({ date: { kind: 'date', date: '2028-02-29', timeZone: 'America/Los_Angeles' } })
    expect(model.calendarOf(row, true)).toEqual({ iso: '2028-02-29', day: '29', month: '2028年2月', weekday: '周二' })
    expect(model.calendarOf(row, false)).toMatchObject({ day: '29', month: 'Feb 2028', weekday: 'Tue' })
    expect(model.calendarOf(meeting({ date: undefined }), true)).toBeNull()
    expect(model.calendarOf(meeting({ date: { kind: 'date', date: '2027-02-29' } }), true)).toBeNull()
  })

  it('日期与时刻都读成同一天的 YYYY-MM-DD，缺日期时是空串', () => {
    expect(model.dateText(meeting())).toBe('2026-11-10')
    expect(model.dateText(meeting({ date: { kind: 'instant', at: '2026-11-10T12:00:00.000Z', timeZone: 'UTC' } }))).toBe('2026-11-10')
    expect(model.dateText(meeting({ date: undefined }))).toBe('')
    expect(model.dateText(null)).toBe('')
  })

  it('摘要优先反馈，没有反馈时用汇报要点，空白压成一行', () => {
    expect(model.snippetOf(meeting())).toBe('补充一个基线对比')
    expect(model.snippetOf(meeting({ feedback: undefined, topics: '第一行\n  第二行' }))).toBe('第一行 第二行')
    expect(model.snippetOf(meeting({ feedback: '', topics: undefined }))).toBe('')
  })

  it('回收倒计时按三十天算，读不出来的时间不给倒计时', () => {
    const now = Date.parse('2026-11-10T00:00:00.000Z')
    expect(model.daysLeft(meeting({ deletedAt: '2026-11-01T00:00:00.000Z' }), now)).toBe(21)
    expect(model.daysLeft(meeting({ deletedAt: '2026-11-10T00:00:00.000Z' }), now)).toBe(30)
    expect(model.daysLeft(meeting({ deletedAt: '不是时间' }), now)).toBeNull()
    expect(model.daysLeft(meeting(), now)).toBeNull()
  })
})

describe('视图过滤与排序', () => {
  const rows = [
    meeting({ id: 'active-old', date: { kind: 'date', date: '2026-10-01', timeZone: 'Asia/Shanghai' } }),
    meeting({ id: 'active-new', date: { kind: 'date', date: '2026-11-10', timeZone: 'Asia/Shanghai' } }),
    meeting({ id: 'no-date', date: undefined, updatedAt: '2026-11-11T00:00:00.000Z' }),
    meeting({ id: 'archived', archived: true, date: { kind: 'date', date: '2026-11-05', timeZone: 'Asia/Shanghai' } }),
    meeting({ id: 'trashed', deletedAt: '2026-11-01T00:00:00.000Z', date: { kind: 'date', date: '2026-11-09', timeZone: 'Asia/Shanghai' } }),
    meeting({ id: 'trashed-archived', archived: true, deletedAt: '2026-11-02T00:00:00.000Z', date: { kind: 'date', date: '2026-11-08', timeZone: 'Asia/Shanghai' } }),
  ]

  it('活跃视图没有归档与回收站，按日期从新到旧，没日期的排最后', () => {
    expect(model.viewRows(rows, 'active').map((row) => row.id)).toEqual(['active-new', 'active-old', 'no-date'])
  })

  it('归档视图只有归档，回收站视图包括归档过的回收记录', () => {
    expect(model.viewRows(rows, 'archived').map((row) => row.id)).toEqual(['archived'])
    expect(model.viewRows(rows, 'trash').map((row) => row.id)).toEqual(['trashed', 'trashed-archived'])
  })

  it('不是数组时不抛错，读成空列表', () => {
    expect(model.viewRows(null, 'active')).toEqual([])
    expect(model.viewRows([null, 42, meeting()], 'active')).toHaveLength(1)
  })
})

describe('材料地址与日期输入', () => {
  it('材料只收 http/https 的完整地址，说明不能为空', () => {
    expect(model.materialValid('https://example.com/a.pdf', '材料')).toBe(true)
    expect(model.materialValid('http://example.com', '材料')).toBe(true)
    expect(model.materialValid('file:///etc/passwd', '材料')).toBe(false)
    expect(model.materialValid('javascript:alert(1)', '材料')).toBe(false)
    expect(model.materialValid('https://example.com', '  ')).toBe(false)
  })

  it('日期输入读成带时区的 date，形状不对时是 null', () => {
    expect(model.dateValue('2026-11-10', 'Asia/Shanghai')).toEqual({ kind: 'date', date: '2026-11-10', timeZone: 'Asia/Shanghai' })
    expect(model.dateValue('2026-11-10', '')).toEqual({ kind: 'date', date: '2026-11-10', timeZone: 'UTC' })
    expect(model.dateValue('2026/11/10', 'Asia/Shanghai')).toBeNull()
    expect(model.dateValue('', 'Asia/Shanghai')).toBeNull()
  })

  it('文案占位符全部替换', () => {
    expect(model.fill('最近 {n} 条 · 共 {total} 条', { n: 3, total: 8 })).toBe('最近 3 条 · 共 8 条')
  })
})

describe('Markdown 提纲', () => {
  const headings = { untitled: '未命名', date: '日期', topics: '汇报要点', feedback: '讨论反馈', questions: '未决问题', materials: '材料', actions: '行动项' }

  it('只写有内容的段落，材料与行动项按状态勾选', () => {
    const md = model.outlineOf({
      title: '第 7 次组会',
      date: '2026-11-11',
      topics: '汇报本周进展',
      feedback: '',
      questions: '静态信道假设是否放宽',
      materials: [{ id: 'm1', url: 'https://example.com/slides', title: '组会幻灯片' }],
    }, [
      { title: '补一个基线对比', status: 'todo' },
      { title: '统一坐标轴量纲', status: 'done' },
      { title: '取消的旧事项', status: 'cancelled' },
    ], headings)
    expect(md).toContain('# 第 7 次组会')
    expect(md).toContain('- 日期：2026-11-11')
    expect(md).toContain('## 汇报要点\n\n汇报本周进展')
    expect(md).not.toContain('## 讨论反馈')
    expect(md).toContain('## 未决问题\n\n静态信道假设是否放宽')
    expect(md).toContain('- [组会幻灯片](https://example.com/slides)')
    expect(md).toContain('## 行动项')
    expect(md).toContain('- [ ] 补一个基线对比')
    expect(md).toContain('- [x] 统一坐标轴量纲')
    expect(md).toContain('- [-] 取消的旧事项')
    expect(md.endsWith('\n')).toBe(true)
  })

  it('没有标题时用未命名，没有行动项时不写行动项段', () => {
    const md = model.outlineOf({ title: '  ', date: '', topics: '', feedback: '', questions: '', materials: [] }, [], headings)
    expect(md).toBe('# 未命名\n')
  })
})

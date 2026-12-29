import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import '../../widgets/standard-records/standard-model.js'

interface Row {
  record: { id: string }
  edition: string
  tab: string
  hint: string
}

const { viewRows } = (globalThis as unknown as {
  StandardRecords: { viewRows(records: object[], view: string, search: string): Row[] }
}).StandardRecords
const samples = JSON.parse(readFileSync(new URL('../../widgets/standard-records/samples.json', import.meta.url), 'utf8'))
const [pending, checked] = samples.m.data.records

describe('标准阅读卡片', () => {
  it('同编号的各版独立显示，保留输入中的 Release 和版本前缀', () => {
    const next = { ...pending, id: 'release-19', release: 'Release 19', version: 'V19.0.0' }
    const rows = viewRows([next, pending, checked], 'active', 'ts００２')
    expect(rows.map(row => row.edition)).toEqual([
      '示例组织 TS 002 · Release 19 · V19.0.0',
      '示例组织 TS 002 · Rel. 18 · v18.2.0',
      '示例组织 TS 002 · Rel. 18 · v18.1.0',
    ])
    expect(viewRows(samples.l.data.records, 'active', 'OPTICAL')[0].edition).toBe('Example REC 5 · v1.0')
  })

  it('核查以手填日期为准，回收站与归档互斥', () => {
    const records = [
      { ...pending, publishedAt: '2026-03-19' },
      checked,
      { ...pending, id: 'archive', archived: true },
      { ...pending, id: 'removed', archived: true, deletedAt: '2026-04-04T20:00:00Z' },
      { kind: 'literature' },
    ]
    const ids = (view: string) => viewRows(records, view, '').map(row => row.record.id)
    expect(ids('pending')).toEqual([pending.id])
    expect(ids('active')).toEqual([pending.id, checked.id])
    expect(ids('archived')).toEqual(['archive'])
    expect(ids('trash')).toEqual(['removed'])
  })

  it('条款、设计与变更请求分别命中对应子页和定位信息', () => {
    const match = (search: string) => viewRows([pending, checked], 'active', search)
    expect(match('5.2')).toMatchObject([{ tab: 'sections', hint: '§ 5.2' }])
    expect(match('20MHz')).toMatchObject([{ tab: 'sections', entryId: 'a' }])
    expect(match('cr010')).toMatchObject([{ tab: 'changes', entryId: 'b', hint: 'CR 010' }])
    expect(match('采样率')).toMatchObject([{ tab: 'changes' }])
    expect(match('2026-03-16')).toMatchObject([{ tab: 'basic' }])
    expect(match('不存在')).toEqual([])
  })
})

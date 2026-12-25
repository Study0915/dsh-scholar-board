import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ICAL from 'ical.js'
import { afterEach, describe, expect, it } from 'vitest'
import { buildIcs, previewIcs } from '../src/records/ics'
import { openRecords } from '../src/records/store'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const ACTOR = { widget: 'research-overview', instance: 'ov-1' }
const homes: string[] = []

afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true })
})

describe('records ICS export', () => {
  it('生成可被 ical.js 解析的 RFC 5545 日历，区分全天与时刻且不包含私有长备注', async () => {
    await mkdir(join(ROOT, '.debug'), { recursive: true })
    const dir = await mkdtemp(join(ROOT, '.debug', 'ics-test-'))
    homes.push(dir)
    const store = await openRecords(join(dir, 'records.json'))

    await store.create({
      kind: 'manuscript',
      title: 'Paper Draft A',
      stage: 'writing',
      due: { kind: 'date', date: '2026-06-15', timeZone: 'Asia/Tokyo' },
      materials: [{ id: 'mat1', kind: 'local', title: 'Secret Local', path: '/private/path/secret.tex' }],
    }, ACTOR)
    await store.create({
      kind: 'action',
      title: 'Check baseline SNR',
      status: 'todo',
      due: { kind: 'instant', at: '2026-06-10T01:30:00Z', timeZone: 'Asia/Tokyo' },
    }, ACTOR)
    await store.create({
      kind: 'action',
      title: 'Already finished item',
      status: 'done',
      due: { kind: 'date', date: '2026-06-01', timeZone: 'Asia/Tokyo' },
    }, ACTOR)

    const preview = previewIcs(store)
    expect(preview.total).toBe(2)
    expect(preview.firstDate).toBe('2026-06-10')
    expect(preview.lastDate).toBe('2026-06-15')

    const ics = buildIcs(store, { now: Date.UTC(2026, 5, 1, 0, 0, 0) })
    expect(ics).not.toContain('/private/path/secret.tex')
    expect(ics).not.toContain('Already finished item')

    const jcal = ICAL.parse(ics)
    const comp = new ICAL.Component(jcal)
    const vevents = comp.getAllSubcomponents('vevent').map((node) => new ICAL.Event(node))
    expect(vevents).toHaveLength(2)

    const allDay = vevents.find((e) => e.summary.includes('Paper Draft A'))
    expect(allDay?.startDate.isDate).toBe(true)
    expect(allDay?.uid).toMatch(/^dsh-scholar-manuscript-/)

    const timed = vevents.find((e) => e.summary.includes('Check baseline SNR'))
    expect(timed?.startDate.isDate).toBe(false)
    expect(timed?.startDate.toJSDate().toISOString()).toBe('2026-06-10T01:30:00.000Z')
  })
})

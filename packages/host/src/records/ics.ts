/**
 * 一键导出 `.ics` 日历（D2、D36）：使用 `ical.js` 与 `luxon` 生成符合 RFC 5545 的日历文件。
 *
 * 只包含隐私安全的标题前缀与日期/时刻，绝不写入本地路径、长备注或外部凭据；
 * 纯日期写作全天 `VALUE=DATE`，带时区的时刻保留 IANA 时区换算后的 UTC 时间。
 */
import { createHash } from 'node:crypto'
import ICAL from 'ical.js'
import { DateTime } from 'luxon'
import type { DomainRecord, Due, RecordKind } from '@dsh-scholar-board/contracts'
import type { RecordsStore } from './store'

export const ICS_KINDS: readonly RecordKind[] = ['manuscript', 'action', 'meeting', 'thesis', 'project', 'course', 'chore']

const KIND_PREFIX: Partial<Record<RecordKind, string>> = {
  manuscript: '稿件',
  action: '行动',
  meeting: '组会',
  thesis: '毕业论文',
  project: '项目',
  course: '课程',
  chore: '事务',
}

export interface IcsEventItem {
  uid: string
  kind: RecordKind
  summary: string
  date: string
  allDay: boolean
  due: Due
}

export interface IcsPreview {
  total: number
  byKind: Partial<Record<RecordKind, number>>
  firstDate?: string
  lastDate?: string
}

function isFinished(record: DomainRecord): boolean {
  if (record.kind === 'action' || record.kind === 'chore') {
    return record.status === 'done' || record.status === 'cancelled'
  }
  if (record.kind === 'manuscript') {
    return record.stage === 'accepted' || record.stage === 'archived'
  }
  return false
}

/** 标题可能直接粘贴了路径或带签名的链接。隐藏整段，避免空格之后的文件名或参数残留。 */
function calendarText(value: string): string {
  if (/(?:https?|file):\/\/|[a-z]:[\\/]|\\\\|(?:^|[\s:：("'（])(?:~|\.\.?)?\/\S/i.test(value)) return '…'
  return value.replace(/\s+/g, ' ').trim().slice(0, 120)
}

function pushDue(out: IcsEventItem[], kind: RecordKind, id: string, title: string, due: Due | undefined, suffix = ''): void {
  if (!due) return
  const prefix = KIND_PREFIX[kind] ?? kind
  const cleanTitle = calendarText(title)
  const label = suffix ? `[${prefix}] ${cleanTitle} · ${calendarText(suffix)}` : `[${prefix}] ${cleanTitle}`
  // 子项 ID 可由用户填写。仅使用稳定标识生成 UID，改名后仍指向同一事件。
  const key = suffix ? createHash('sha256').update(id).digest('hex') : id
  const uid = `dsh-scholar-${kind}-${key}@local`
  if (due.kind === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(due.date)) {
    out.push({ uid, kind, summary: label, date: due.date, allDay: true, due })
  } else if (due.kind === 'instant' && typeof due.at === 'string') {
    const dt = DateTime.fromISO(due.at, { zone: due.timeZone || 'UTC' })
    if (dt.isValid) {
      out.push({ uid, kind, summary: label, date: dt.toISODate()!, allDay: false, due })
    }
  }
}

export function collectIcsEvents(store: RecordsStore, options: { kinds?: readonly RecordKind[], includeFinished?: boolean } = {}): IcsEventItem[] {
  const allowed = new Set<RecordKind>(options.kinds ?? ICS_KINDS)
  const records = store.snapshot({ includeArchived: false, includeTrashed: false })
  const events: IcsEventItem[] = []

  for (const record of records) {
    if (!allowed.has(record.kind)) continue
    if (!options.includeFinished && isFinished(record)) continue
    if (record.kind === 'manuscript' || record.kind === 'action' || record.kind === 'chore') {
      pushDue(events, record.kind, record.id, record.title, record.due)
    } else if (record.kind === 'meeting') {
      pushDue(events, record.kind, record.id, record.title, record.date)
    } else if ((record.kind === 'thesis' || record.kind === 'project') && Array.isArray(record.milestones)) {
      for (const ms of record.milestones) {
        if (!options.includeFinished && ms.status === 'done') continue
        pushDue(events, record.kind, `${record.id}-${ms.id}`, record.title, ms.due, ms.label)
      }
    } else if (record.kind === 'course' && Array.isArray(record.work)) {
      for (const item of record.work) {
        if (!options.includeFinished && item.status === 'done') continue
        pushDue(events, record.kind, `${record.id}-${item.id}`, record.title, item.due, item.title)
      }
    }
  }

  events.sort((a, b) => a.date.localeCompare(b.date) || a.uid.localeCompare(b.uid))
  return events
}

export function previewIcs(store: RecordsStore, options: { kinds?: readonly RecordKind[], includeFinished?: boolean } = {}): IcsPreview {
  const events = collectIcsEvents(store, options)
  const byKind: Partial<Record<RecordKind, number>> = {}
  for (const ev of events) {
    byKind[ev.kind] = (byKind[ev.kind] ?? 0) + 1
  }
  return {
    total: events.length,
    byKind,
    ...(events[0] ? { firstDate: events[0].date } : {}),
    ...(events.at(-1) ? { lastDate: events.at(-1)!.date } : {}),
  }
}

export function buildIcs(store: RecordsStore, options: { kinds?: readonly RecordKind[], includeFinished?: boolean, now?: number } = {}): string {
  const events = collectIcsEvents(store, options)
  const cal = new ICAL.Component(['vcalendar', [], []])
  cal.updatePropertyWithValue('prodid', '-//dsh-scholar-board//Scholar Calendar//ZH')
  cal.updatePropertyWithValue('version', '2.0')
  cal.updatePropertyWithValue('calscale', 'GREGORIAN')
  cal.updatePropertyWithValue('x-wr-calname', 'dsh-scholar-board')

  const dtstamp = ICAL.Time.fromJSDate(new Date(options.now ?? Date.now()), true)
  for (const ev of events) {
    const vevent = new ICAL.Component('vevent')
    const event = new ICAL.Event(vevent)
    event.uid = ev.uid
    event.summary = ev.summary
    vevent.updatePropertyWithValue('dtstamp', dtstamp)
    if (ev.due.kind === 'date') {
      const start = DateTime.fromISO(ev.due.date, { zone: 'UTC' })
      const startTime = ICAL.Time.fromDateString(start.toISODate()!)
      startTime.isDate = true
      const endTime = ICAL.Time.fromDateString(start.plus({ days: 1 }).toISODate()!)
      endTime.isDate = true
      event.startDate = startTime
      event.endDate = endTime
    } else {
      const start = DateTime.fromISO(ev.due.at, { zone: ev.due.timeZone || 'UTC' }).toUTC()
      event.startDate = ICAL.Time.fromJSDate(start.toJSDate(), true)
      event.endDate = ICAL.Time.fromJSDate(start.plus({ minutes: 60 }).toJSDate(), true)
    }
    cal.addSubcomponent(vevent)
  }

  return `${cal.toString()}\r\n`
}

/**
 * 学术记录卡片共享运行时工具（D7、D16、D36）：内置组件与用户组件共用同一组方法。
 *
 * 消除十余张科研卡片之间重复的订阅接入、日期倒计时、DOM 构造与抽屉打开胶水代码，
 * 让每张卡片只聚焦自己的视图与单步交互。
 */
import type { BibtexSource, DomainRecord, RecordKind, RecordOpenMode } from '@dsh-scholar-board/contracts'
import { RECORDS_LIMITS, dueDateString, formatBibtex, meetingFeedback, todayLocalIso } from '@dsh-scholar-board/contracts'

import { bindFeed, readAll } from './record-feed'

const DAY_MS = 86_400_000

export interface CountdownInfo {
  label: string
  tone: 'ok' | 'warn' | 'danger' | 'idle'
  days: number | null
}

export interface ScholarOpenArgs {
  kind: RecordKind
  id?: string
  mode?: RecordOpenMode
  tab?: string
  prefill?: Record<string, unknown>
}

export interface RecordFeedBinding {
  refresh(query?: Record<string, unknown>): Promise<void>
  destroy(): void
}

export interface ScholarRuntimeApi {
  readonly relatedLimit: number
  meetingFeedback: typeof meetingFeedback
  readAll(query: object): ReturnType<typeof readAll>
  isZh(): boolean
  t(copy: Record<string, { zh: string, en: string }> | undefined, key: string, vars?: Record<string, string | number>): string
  open(args: ScholarOpenArgs): Promise<unknown>
  formatDate(due: unknown): string
  countdown(due: unknown, zh?: boolean): CountdownInfo
  formatBibtex(record: BibtexSource): string
  el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K]
  bindRecords(options: {
    views?: HTMLElement
    kind?: RecordKind
    onRecords(records: DomainRecord[], meta: { total: number, truncated: boolean }): void
    onError?(message: string): void
    onLoading?(): void
    timeoutMs?: number
  }): RecordFeedBinding
}

function computeCountdown(due: unknown, zh: boolean): CountdownInfo {
  const iso = dueDateString(due)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return { label: zh ? '无期限' : 'No date', tone: 'idle', days: null }
  }
  const target = Date.parse(`${iso}T00:00:00Z`)
  const today = Date.parse(`${todayLocalIso()}T00:00:00Z`)
  if (Number.isNaN(target) || Number.isNaN(today)) {
    return { label: iso, tone: 'idle', days: null }
  }
  const days = Math.round((target - today) / DAY_MS)
  if (days < 0) {
    const past = Math.abs(days)
    return { label: zh ? `逾期 ${past} 天` : `-${past}d`, tone: 'danger', days }
  }
  if (days === 0) return { label: zh ? '今天' : 'Today', tone: 'warn', days: 0 }
  if (days <= 7) return { label: `D-${days}`, tone: 'warn', days }
  return { label: `D-${days}`, tone: 'ok', days }
}

export function createScholarRuntime(deps: {
  getLang(): string
  t(key: string): string
  getData(): unknown
  onData(handler: (data: unknown) => void): () => void
  call(capability: string, args?: unknown): Promise<unknown>
}): ScholarRuntimeApi {
  const isZh = (): boolean => deps.getLang().toLowerCase().startsWith('zh')

  return {
    isZh,
    relatedLimit: RECORDS_LIMITS.related,
    meetingFeedback,
    readAll: query => readAll(deps, query),
    t(copy, key, vars) {
      let raw = deps.t(key)
      if (raw === key || raw === '') {
        const entry = copy?.[key]
        raw = entry ? (isZh() ? entry.zh : entry.en) : key
      }
      if (!vars) return raw
      let out = raw
      for (const [name, value] of Object.entries(vars)) {
        out = out.split(`{${name}}`).join(String(value))
      }
      return out
    },
    open: (args) => deps.call('widget-board:records.open', args),
    formatDate: dueDateString,
    countdown: (due, zh) => computeCountdown(due, zh ?? isZh()),
    formatBibtex,
    el(tag, className, text) {
      const node = document.createElement(tag)
      if (className) node.className = className
      if (text !== undefined) node.textContent = text
      return node
    },
    bindRecords: options => bindFeed(deps, options),
  }
}

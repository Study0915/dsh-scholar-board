/**
 * 学术记录卡片共享运行时工具（D7、D16、D36）：内置组件与用户组件共用同一组方法。
 *
 * 消除十余张科研卡片之间重复的订阅接入、日期倒计时、DOM 构造与抽屉打开胶水代码，
 * 让每张卡片只聚焦自己的视图与单步交互。
 */
import type { BibtexSource, DomainRecord, RecordKind, RecordOpenMode, RecordsView } from '@dsh-scholar-board/contracts'
import { dueDateString, formatBibtex, todayLocalIso } from '@dsh-scholar-board/contracts'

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
  isZh(): boolean
  t(copy: Record<string, { zh: string, en: string }> | undefined, key: string, vars?: Record<string, string | number>): string
  open(args: ScholarOpenArgs): Promise<unknown>
  formatDate(due: unknown): string
  countdown(due: unknown, zh?: boolean): CountdownInfo
  formatBibtex(record: BibtexSource): string
  el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K]
  bindRecords(options: {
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
    bindRecords({ kind, onRecords, onError, onLoading, timeoutMs = 4000 }) {
      let settled = false
      let disposed = false
      let timer: number | null = null

      const emit = (payload: unknown): void => {
        if (disposed || payload === null || typeof payload !== 'object') return
        const view = payload as Partial<RecordsView>
        if (!Array.isArray(view.records)) return
        settled = true
        if (timer !== null) {
          window.clearTimeout(timer)
          timer = null
        }
        const filtered = kind ? view.records.filter((r) => r.kind === kind) : view.records
        onRecords(filtered, {
          total: typeof view.total === 'number' ? view.total : filtered.length,
          truncated: Boolean(view.truncated),
        })
      }

      const refresh = async (extraQuery: Record<string, unknown> = {}): Promise<void> => {
        if (disposed) return
        if (!settled) onLoading?.()
        try {
          const query = kind ? { kind, ...extraQuery } : extraQuery
          const view = await deps.call('widget-board:records.read', query)
          emit(view)
        } catch (error: unknown) {
          if (!disposed) onError?.(error instanceof Error ? error.message : String(error))
        }
      }

      const unsub = deps.onData(emit)
      const initial = deps.getData()
      if (initial !== undefined && initial !== null) {
        emit(initial)
      } else {
        onLoading?.()
        timer = window.setTimeout(() => {
          if (!settled && !disposed) void refresh()
        }, Math.min(timeoutMs, 1800))
      }

      return {
        refresh,
        destroy() {
          disposed = true
          unsub()
          if (timer !== null) window.clearTimeout(timer)
        },
      }
    },
  }
}

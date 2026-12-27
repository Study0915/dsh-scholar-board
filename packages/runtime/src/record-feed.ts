import type { DomainRecord, RecordsView } from '@dsh-scholar-board/contracts'
import type { RecordFeedBinding, ScholarRuntimeApi } from './scholar-card'

type Options = Parameters<ScholarRuntimeApi['bindRecords']>[0]
type Source = {
  getData(): unknown
  onData(handler: (data: unknown) => void): () => void
  call(capability: string, args: object): Promise<unknown>
}

/** 订阅只携带活跃记录的第一页。历史视图始终按需查询，迟到的页不能覆盖新筛选。 */
export function bindFeed(deps: Source, options: Options): RecordFeedBinding {
  const { kind, views, onRecords, onLoading, onError, timeoutMs = 4000 } = options
  let generation = 0
  let disposed = false
  let history = ''
  let timer: number | undefined
  let liveData: RecordsView | undefined

  const show = (records: DomainRecord[]): void => {
    const rows = kind ? records.filter(row => row.kind === kind) : records
    onRecords(rows, { total: rows.length, truncated: false })
  }

  const refresh = async (extra: Record<string, unknown> = {}): Promise<void> => {
    if (disposed) return
    const run = ++generation
    const query = { ...(kind ? { kind } : {}), ...extra, ...scope(history) }
    try {
      const records = await readAll(deps, query, () => disposed || run !== generation)
      if (!disposed && run === generation) show(records)
    } catch (error) {
      if (!disposed && run === generation) onError?.(error instanceof Error ? error.message : String(error))
    }
  }

  const receive = (data: unknown): void => {
    if (disposed || !Array.isArray((data as RecordsView | null)?.records)) return
    window.clearTimeout(timer)
    liveData = data as RecordsView
    if (history || liveData.truncated) void refresh()
    else { ++generation; show(liveData.records) }
  }

  function changeView(event: Event): void {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-view],[data-filter]') : null
    if (!button) return
    const value = button.dataset.view ?? button.dataset.filter
    const next = value === 'trash' || value === 'archived' ? value : ''
    if (history === next && !next) return
    history = next
    if (!history && liveData && !liveData.truncated) { ++generation; show(liveData.records) }
    else { onLoading?.(); void refresh() }
  }

  views?.addEventListener('click', changeView)
  const unsubscribe = deps.onData(receive)
  receive(deps.getData())
  if (!liveData) {
    onLoading?.()
    timer = window.setTimeout(() => { void refresh() }, Math.min(timeoutMs, 1800))
  }
  return {
    refresh,
    destroy() {
      disposed = true
      window.clearTimeout(timer)
      views?.removeEventListener('click', changeView)
      unsubscribe()
    },
  }
}

function scope(history: string): { includeArchived?: boolean, includeTrashed?: boolean } {
  if (history === 'archived') return { includeArchived: true }
  if (history === 'trash') return { includeTrashed: true }
  return {}
}

export async function readAll(deps: Source, query: object, obsolete = (): boolean => false): Promise<DomainRecord[]> {
  const rows = new Map<string, DomainRecord>()
  let offset = 0
  do {
    const page = await deps.call('widget-board:records.read', { ...query, offset }) as RecordsView
    if (obsolete()) return []
    for (const record of page.records) rows.set(record.id, record)
    if (!page.truncated) break
    if (page.nextOffset === undefined || page.nextOffset <= offset) throw new Error('记录分页没有前进')
    offset = page.nextOffset
  } while (true)
  return [...rows.values()]
}

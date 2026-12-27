/**
 * 记录抽屉的统一关联选择器（D36）：在抽屉内完成跨类型关联勾选、检索与跳转来源。
 *
 * `related` 存前向引用，反向引用由宿主通过 `records.read({ references })` 实时查出。
 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { DomainRecord, RecordKind, RecordRef, RecordsView } from '@dsh-scholar-board/contracts'
import { RELATION_KINDS } from '@dsh-scholar-board/contracts'
import { callInstanceCapability } from '../snapshot'
import { KIND_TITLES } from './types'

export function DrawerRelations({
  caller,
  selfRef,
  related,
  onChange,
  disabled,
  zh,
  onOpen,
}: {
  caller: string
  selfRef?: RecordRef
  related: RecordRef[]
  onChange: (next: RecordRef[]) => void
  disabled: boolean
  zh: boolean
  onOpen: (ref: RecordRef) => void
}): ReactNode {
  const [expanded, setExpanded] = useState(() => Boolean(selfRef) || related.length > 0)
  const [search, setSearch] = useState('')
  const [filterKind, setFilterKind] = useState<string>('')
  const [candidates, setCandidates] = useState<DomainRecord[]>([])
  const [queryState, setQueryState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [resolved, setResolved] = useState<Map<string, DomainRecord>>(new Map())
  const [resolving, setResolving] = useState(related.length > 0)
  const [resolveFailed, setResolveFailed] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (!expanded) return
    const controller = new AbortController()
    let live = true
    const ids = [...new Set(related.map((ref) => ref.id))]
    if (ids.length === 0) {
      setResolved(current => current.size ? new Map() : current)
      setResolving(false)
      setResolveFailed(false)
      return
    }
    setResolving(true)
    setResolveFailed(false)
    void callInstanceCapability(
      caller,
      'widget-board:records.read',
      { ids, includeArchived: true, includeTrashed: true },
      controller.signal,
    ).then((res) => {
      if (!live) return
      const view = res as RecordsView
      const map = new Map<string, DomainRecord>()
      for (const row of view.records) map.set(`${row.kind}:${row.id}`, row)
      setResolved(map)
      setResolving(false)
      setResolveFailed(false)
    }, () => {
      if (!live) return
      setResolving(false)
      setResolveFailed(true)
    })
    return () => { live = false; controller.abort() }
  }, [caller, related, refreshTick, expanded])

  useEffect(() => {
    if (!expanded) return
    const controller = new AbortController()
    let live = true
    setQueryState('loading')
    const query: Record<string, unknown> = {}
    if (filterKind !== '') query.kind = filterKind
    if (search.trim() !== '') query.search = search.trim()
    void callInstanceCapability(caller, 'widget-board:records.read', query, controller.signal).then((res) => {
      if (!live) return
      const view = res as RecordsView
      const list = view.records.filter((row) =>
        RELATION_KINDS.includes(row.kind)
        && !(selfRef && row.kind === selfRef.kind && row.id === selfRef.id),
      )
      setCandidates(list.slice(0, 30))
      setQueryState('ready')
    }, () => {
      if (live) setQueryState('failed')
    })
    return () => { live = false; controller.abort() }
  }, [caller, filterKind, search, selfRef?.kind, selfRef?.id, refreshTick, expanded])

  const selectedKeys = new Set(related.map((ref) => `${ref.kind}:${ref.id}`))

  const toggle = (row: DomainRecord, checked: boolean): void => {
    const key = `${row.kind}:${row.id}`
    if (checked) {
      if (selectedKeys.has(key)) return
      onChange([...related, { kind: row.kind, id: row.id }])
    } else {
      onChange(related.filter((ref) => `${ref.kind}:${ref.id}` !== key))
    }
  }

  const badgeOf = (row?: DomainRecord): string => {
    if (!row) return ''
    if (row.deletedAt) return zh ? ' · 回收站' : ' · Trash'
    if (row.archived) return zh ? ' · 已归档' : ' · Archived'
    return ''
  }

  return (
    <section className="dsh-scholar-board__drawer-section w-record-relations" data-role="drawer-relations">
      <div className="dsh-scholar-board__drawer-section-head">
        <h3 className="dsh-scholar-board__drawer-section-title">
          <button type="button" data-action="toggle-relations" className="dsh-scholar-board__drawer-rel-toggle"
            aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
            <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
            {zh ? '关联与来源' : 'Relations and sources'}
            {related.length ? ' (' + String(related.length) + ')' : null}
          </button>
        </h3>
        {expanded ? <button
          type="button"
          className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--ghost"
          onClick={() => setRefreshTick((v) => v + 1)}
        >
          {zh ? '刷新' : 'Refresh'}
        </button> : <span className="dsh-scholar-board__drawer-hint">{zh ? '展开以关联记录' : 'Expand to link records'}</span>}
      </div>
      {expanded && <>
      {resolveFailed ? (
        <p className="dsh-scholar-board__drawer-error" role="status">
          {zh ? '来源读取失败，关联仍保留' : 'Could not read sources; links are preserved'}
        </p>
      ) : null}
      {related.length > 0 ? (
        <ul className="dsh-scholar-board__drawer-rel-list">
          {related.map((ref) => {
            const found = resolved.get(`${ref.kind}:${ref.id}`)
            const label = found ? `${found.title}${badgeOf(found)}`
              : resolving ? (zh ? '读取来源中…' : 'Loading source…')
                : resolveFailed ? (zh ? '来源读取失败' : 'Source unavailable')
                  : (zh ? '来源缺失' : 'Source missing')
            return (
              <li key={`${ref.kind}:${ref.id}`} className="dsh-scholar-board__drawer-rel-item">
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-rel-open"
                  onClick={() => onOpen(ref)}
                >
                  <span className="dsh-scholar-board__drawer-rel-kind">
                    {zh ? KIND_TITLES[ref.kind].zh : KIND_TITLES[ref.kind].en}
                  </span>
                  <span>{label}</span>
                </button>
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-icon-btn"
                  disabled={disabled}
                  aria-label={zh ? '移除关联' : 'Unlink'}
                  onClick={() => onChange(related.filter((r) => !(r.kind === ref.kind && r.id === ref.id)))}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="dsh-scholar-board__drawer-hint">{zh ? '勾选记录即可关联。' : 'Select records to link.'}</p>
      )}

      <div className="dsh-scholar-board__drawer-rel-filters">
        <select
          className="dsh-scholar-board__drawer-select dsh-scholar-board__drawer-select--compact"
          value={filterKind}
          disabled={disabled}
          aria-label={zh ? '按类型筛选' : 'Filter kind'}
          onChange={(event) => setFilterKind(event.target.value)}
        >
          <option value="">{zh ? '全部类型' : 'All kinds'}</option>
          {RELATION_KINDS.map((kind) => (
            <option key={kind} value={kind}>{zh ? KIND_TITLES[kind as RecordKind].zh : KIND_TITLES[kind as RecordKind].en}</option>
          ))}
        </select>
        <input
          className="dsh-scholar-board__drawer-input"
          type="search"
          aria-label={zh ? '搜索关联记录' : 'Search records to link'}
          value={search}
          disabled={disabled}
          placeholder={zh ? '搜索标题以关联…' : 'Search records to link…'}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {queryState === 'failed' ? (
        <p className="dsh-scholar-board__drawer-error" role="status">{zh ? '读取失败，请点击刷新重试。' : 'Could not load records. Select Refresh to retry.'}</p>
      ) : queryState === 'loading' ? (
        <p className="dsh-scholar-board__drawer-hint" role="status">{zh ? '正在查找记录…' : 'Searching…'}</p>
      ) : candidates.length > 0 ? (
        <ul className="dsh-scholar-board__drawer-rel-picker">
          {candidates.map((row) => {
            const key = `${row.kind}:${row.id}`
            const checked = selectedKeys.has(key)
            return (
              <li key={key}>
                <label className="dsh-scholar-board__drawer-rel-choice">
                  <input
                    type="checkbox"
                    aria-label={row.title}
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) => toggle(row, event.target.checked)}
                  />
                  <span className="dsh-scholar-board__drawer-rel-kind">
                    {zh ? KIND_TITLES[row.kind].zh : KIND_TITLES[row.kind].en}
                  </span>
                  <span className="dsh-scholar-board__drawer-rel-title">{row.title}</span>
                </label>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="dsh-scholar-board__drawer-hint" role="status">{search.trim() || filterKind
          ? (zh ? '没有匹配的记录，请调整筛选条件。' : 'No matches. Try another search.')
          : (zh ? '还没有可关联的记录，可以稍后补充。' : 'No records to link yet. You can add them later.')}</p>
      )}
      </>}
    </section>
  )
}

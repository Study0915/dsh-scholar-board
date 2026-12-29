/**
 * 统一右侧滑出记录编辑器抽屉（D7、D10、D36）。
 *
 * 接管公开客户端能力 `widget-board:records.open`：
 * - `mode: 'view'`（旧 `{ kind, id }` 调用的默认行为）：展示只读来源详情、前向关联与反向引用，支持堆栈导航与一键切入编辑；
 * - `mode: 'edit'`：直接进入宽敞的 520px 右侧表单编辑，带草稿留存、409 冲突解决、归档/回收站与快捷键 `Ctrl/Cmd+S`；
 * - `mode: 'create'`：按 `kind` 与可选 `prefill` 创建新记录，保存后写入共享记录库并自动广播给全部关联卡片。
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  DomainRecord,
  RecordKind,
  RecordOpenMode,
  RecordRef,
  RecordWriteResult,
} from '@dsh-scholar-board/contracts'
import { RECORDS_EXPORT_ICS_CAPABILITY, RELATION_KINDS, parseRecordOpenRequest, recordReferences } from '@dsh-scholar-board/contracts'
import { registerClientCapability } from '../capabilities'
import { isChinese } from '../copy'
import { downloadCalendarIcs } from '../ics-download'
import { callInstanceCapability } from '../snapshot'
import { ActionEditor, ChoreEditor, CourseEditor, MeetingEditor, MemberEditor, ProjectEditor, ThesisEditor } from './drawer-daily'
import { LiteratureEditor } from './drawer-literature'
import { ManuscriptEditor } from './drawer-manuscript'
import { DrawerRelations } from './drawer-relations'
import { ResearchEditor, TopicEditor, RunEditor } from './drawer-research-run'
import { readRecords, readSources } from './drawer-sources'
import { StandardEditor } from './drawer-standard'
import { DrawerView } from './drawer-view'
import type { EditorSectionProps } from './types'
import { KIND_TITLES, buildWritePayload, defaultDraftFor, newStandardVersion } from './types'

interface DrawerEntry {
  kind: RecordKind
  id?: string
  mode: RecordOpenMode
  caller: string
  tab?: string
  prefill?: Record<string, unknown>
  scroll: number
}

function renderKindEditor(kind: RecordKind, props: EditorSectionProps): ReactNode {
  switch (kind) {
    case 'literature': return <LiteratureEditor {...props} />
    case 'standard': return <StandardEditor {...props} />
    case 'manuscript': return <ManuscriptEditor {...props} />
    case 'run': return <RunEditor {...props} />
    case 'research': return <ResearchEditor {...props} />
    case 'topic': return <TopicEditor {...props} />
    case 'meeting': return <MeetingEditor {...props} />
    case 'action': return <ActionEditor {...props} />
    case 'thesis': return <ThesisEditor {...props} />
    case 'project': return <ProjectEditor {...props} />
    case 'course': return <CourseEditor {...props} />
    case 'chore': return <ChoreEditor {...props} />
    case 'member': return <MemberEditor {...props} />
    default: return null
  }
}

export function RecordDrawer({ anchor }: { anchor: HTMLElement | null }): ReactNode {
  const [stack, setStack] = useState<DrawerEntry[]>([])
  const [record, setRecord] = useState<DomainRecord | null>(null)
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null)
  const [dirty, setDirty] = useState(false)
  const [outgoing, setOutgoing] = useState<DomainRecord[]>([])
  const [incoming, setIncoming] = useState<DomainRecord[]>([])
  const [offset, setOffset] = useState<number | undefined>()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const [status, setStatus] = useState('')
  const [doiStatus, setDoiStatus] = useState('')
  const [conflict, setConflict] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [generation, setGeneration] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)

  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const saveFocus = useRef<HTMLElement | null>(null)
  const entry = stack.at(-1)
  const drafts = useRef(new Map<string, { draft: Record<string, unknown>, record: DomainRecord | null }>())
  const positions = useRef(new Map<string, { tab?: string, scroll: number }>())
  const createdEntry = useRef<DrawerEntry | null>(null)
  const editorKey = entry?.id ?? entry?.kind
  const rememberTab = useCallback((tab: string): void => {
    if (editorKey) positions.current.set(editorKey, { tab, scroll: positions.current.get(editorKey)?.scroll ?? 0 })
  }, [editorKey])
  const activeEntry = useRef(entry)
  activeEntry.current = entry

  const zh = isChinese()
  const t = (cn: string, en: string): string => (zh ? cn : en)

  const closeImmediately = useCallback((): void => {
    drafts.current.clear()
    positions.current.clear()
    setDraft(null)
    setRecord(null)
    setStack([])
    setDirty(false)
    setConfirmClose(false)
    setConflict(false)
    setStatus('')
    setFailure('')
    previousFocus.current?.focus()
  }, [])

  const requestClose = useCallback((): void => {
    if (saving) return
    if (dirty || drafts.current.size > 0) {
      if (bodyRef.current) bodyRef.current.scrollTop = 0
      setConfirmClose(true)
      return
    }
    closeImmediately()
  }, [closeImmediately, dirty, saving])

  useEffect(() => registerClientCapability('widget-board:records.open', {
    available: () => true,
    call(call) {
      if (call.preview || call.detached) throw new Error('记录详情需要打开看板页面')
      if (activeEntry.current) throw new Error('请先关闭当前记录')
      const req = parseRecordOpenRequest(call.args)
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setConfirmClose(false)
      setConflict(false)
      setDirty(false)
      setStatus('')
      setFailure('')
      setDoiStatus('')
      setStack([{
        kind: req.kind,
        id: req.id,
        mode: req.mode,
        caller: call.instance.id,
        prefill: req.prefill,
        tab: req.tab,
        scroll: 0,
      }])
      return { opened: true }
    },
  }), [])

  useEffect(() => registerClientCapability('widget-board:card.props', {
    available: () => true,
    async call(call) {
      if (call.preview || call.detached) throw new Error('预览模式下不能修改卡片属性')
      const body = call.args as { patch?: Record<string, unknown>, refresh?: boolean } | null
      if (!body || !body.patch || typeof body.patch !== 'object' || Array.isArray(body.patch)) {
        throw new Error('card.props 需要 patch 对象')
      }
      const nextProps = { ...(call.instance.props ?? {}), ...body.patch }
      const id = encodeURIComponent(call.instance.id)
      const resp = await fetch(`api/widget-board/instance/${id}/props`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ props: nextProps }),
        signal: call.signal,
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({})) as { error?: string }
        throw new Error(err.error || '更新卡片属性失败')
      }
      if (body.refresh !== false) {
        await fetch(`api/widget-board/instance/${id}/refresh`, { method: 'POST', signal: call.signal }).catch(() => {})
      }
      return { props: nextProps }
    },
  }), [])

  useEffect(() => registerClientCapability(`widget-board:${RECORDS_EXPORT_ICS_CAPABILITY}`, {
    available: () => true,
    async call(call) {
      if (call.preview || call.detached) throw new Error('预览模式下不能导出日历')
      const body = (call.args ?? {}) as Record<string, unknown>
      if (typeof body !== 'object' || Array.isArray(body) || (body.kinds !== undefined && !Array.isArray(body.kinds))) {
        throw new Error('请提供有效的日历导出范围')
      }
      const options = {
        ...(Array.isArray(body.kinds) ? { kinds: body.kinds as RecordKind[] } : {}),
        ...(body.includeFinished === true ? { includeFinished: true } : {}),
      }
      return await downloadCalendarIcs(options, call.signal)
    },
  }), [])

  useLayoutEffect(() => {
    if (!entry || !anchor) return
    const update = (): void => setRect(anchor.getBoundingClientRect())
    update()
    const observer = new ResizeObserver(update)
    observer.observe(anchor)
    window.addEventListener('resize', update)
    return () => { observer.disconnect(); window.removeEventListener('resize', update) }
  }, [entry, anchor])

  useEffect(() => {
    if (!entry) return
    // 新建写入的响应已含完整记录和修订号，保留编辑器、焦点和保存反馈。
    if (createdEntry.current === entry) { createdEntry.current = null; return }
    panelRef.current?.focus()
    setFailure('')
    setStatus('')
    setDoiStatus('')
    setConflict(false)
    setConfirmClose(false)

    const cached = drafts.current.get(entry.id ?? entry.kind)
    setDirty(false)
    if (cached && entry.mode !== 'view') {
      setRecord(cached.record)
      setDraft(cached.draft)
      setDirty(true)
      setLoading(false)
      requestAnimationFrame(() => { if (bodyRef.current) bodyRef.current.scrollTop = entry.scroll })
      return
    }
    if (entry.mode === 'create') {
      if (bodyRef.current) bodyRef.current.scrollTop = 0
      setLoading(false)
      setRecord(null)
      setOutgoing([])
      setIncoming([])
      setOffset(undefined)
      setDraft(defaultDraftFor(entry.kind, entry.prefill))
      setDirty(false)
      return
    }

    const controller = new AbortController()
    let live = true

    setLoading(true)
    setRecord(null)
    setDraft(null)
    setOutgoing([])
    setIncoming([])
    setOffset(undefined)

    void (async () => {
      const id = entry.id!
      const data = await readSources(entry.caller, [id], controller.signal)
      if (!live) return
      const found = data.find((row) => row.id === id && row.kind === entry.kind) ?? null
      if (found) {
        setDraft({ ...(found as unknown as Record<string, unknown>) })
        setDirty(false)
        if (entry.mode === 'view') {
          const resolved = await readSources(entry.caller, recordReferences(found).map(ref => ref.id), controller.signal)
          const back = await readRecords(entry.caller, {
            references: { kind: entry.kind, id }, includeArchived: true, includeTrashed: true,
          }, controller.signal)
          if (!live) return
          setOutgoing(resolved)
          setIncoming(back.records)
          setOffset(back.nextOffset)
        }
      }
      if (live) {
        setRecord(found)
        setLoading(false)
        requestAnimationFrame(() => { if (bodyRef.current) bodyRef.current.scrollTop = entry.scroll })
      }
    })().catch((error: unknown) => {
      if (live) {
        setFailure(String(error instanceof Error ? error.message : error))
        setLoading(false)
      }
    })
    return () => { live = false; controller.abort() }
  }, [entry?.kind, entry?.id, entry?.mode, entry?.caller, generation])

  const patchDraft = useCallback((changes: Record<string, unknown>): void => {
    setDraft((prev) => (prev ? { ...prev, ...changes } : prev))
    setDirty(true)
    setStatus('')
    setConflict(false)
  }, [])

  const beginSaving = useCallback((): void => {
    const panel = panelRef.current
    const active = panel?.ownerDocument.activeElement
    saveFocus.current = active instanceof HTMLElement && panel?.contains(active) ? active : panel
    setSaving(true)
  }, [])

  useLayoutEffect(() => {
    if (saving || !saveFocus.current) return
    const previous = saveFocus.current
    saveFocus.current = null
    const panel = panelRef.current
    // 保存时禁用控件可能让浏览器丢失焦点。用户已转到其他控件时不干预。
    if (!panel || panel.ownerDocument.activeElement !== panel.ownerDocument.body) return
    const target = panel.contains(previous) && !previous.matches(':disabled') && previous.getClientRects().length ? previous : panel
    target.focus({ preventScroll: true })
  }, [saving])

  const saveRecord = useCallback(async (): Promise<void> => {
    if (!entry || !draft || saving || record?.deletedAt) return
    const showError = (message: string): void => {
      if (bodyRef.current) bodyRef.current.scrollTop = 0
      setFailure(message)
    }
    const title = String(draft.title ?? '').trim()
    if (!title) {
      showError(t('标题不能是空的。', 'Title is required.'))
      return
    }
    if (entry.kind === 'standard' && ['organization', 'number', 'version'].some(key => !String(draft[key] ?? '').trim())) {
      showError(t('请在「规范版本」填写组织、规范编号和版本号。', 'Enter the organization, standard number and version under Version.'))
      return
    }
    if (entry.kind === 'course') {
      const termLabel = String((draft.term as { label?: string } | undefined)?.label ?? '').trim()
      if (!termLabel) {
        setFailure(t('课程学期不能是空的。', 'Course term label is required.'))
        return
      }
    }
    beginSaving()
    setFailure('')
    setConflict(false)
    try {
      if (entry.mode === 'create') {
        const payload = buildWritePayload(draft, 'create')
        const result = (await callInstanceCapability(entry.caller, 'widget-board:records.write', {
          op: 'create',
          record: payload,
        })) as RecordWriteResult
        drafts.current.delete(entry.id ?? entry.kind)
        setRecord(result.record)
        setDraft({ ...(result.record as unknown as Record<string, unknown>) })
        setDirty(false)
        setStatus(t('已保存', 'Saved'))
        const created: DrawerEntry = { ...entry, id: result.record.id, mode: 'edit' }
        createdEntry.current = created
        positions.current.delete(entry.kind)
        setStack(prev => [...prev.slice(0, -1), created])
      } else if (record) {
        const patch = buildWritePayload(draft, 'update', record)
        const result = (await callInstanceCapability(entry.caller, 'widget-board:records.write', {
          op: 'update',
          id: record.id,
          expectedRevision: record.revision,
          patch,
        })) as RecordWriteResult
        drafts.current.delete(entry.id ?? entry.kind)
        setRecord(result.record)
        setDraft({ ...(result.record as unknown as Record<string, unknown>) })
        setDirty(false)
        setStatus(t('已保存', 'Saved'))
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error)
      if (/409|冲突|revision|过期/.test(message)) {
        setConflict(true)
        showError(t('这条记录在别处已更新，请载入最新内容或重试。', 'Record changed elsewhere. Load latest or retry.'))
      } else {
        showError(message)
      }
    } finally {
      setSaving(false)
    }
  }, [beginSaving, draft, entry, record, saving, zh])

  const runLifecycle = useCallback(async (op: 'archive' | 'restore' | 'trash'): Promise<void> => {
    if (!entry || !record || saving || dirty) return
    beginSaving()
    setFailure('')
    try {
      const result = (await callInstanceCapability(entry.caller, 'widget-board:records.write', {
        op,
        id: record.id,
        expectedRevision: record.revision,
      })) as RecordWriteResult
      setRecord(result.record)
      setDraft({ ...(result.record as unknown as Record<string, unknown>) })
      setDirty(false)
      setStatus(op === 'trash' ? t('已移入回收站', 'Moved to trash') : op === 'archive' ? t('已归档', 'Archived') : t('已恢复', 'Restored'))
    } catch (error: unknown) {
      setFailure(error instanceof Error ? error.message : String(error))
    } finally {
      setSaving(false)
    }
  }, [beginSaving, entry, record, saving, dirty, zh])

  const createLinkedAction = useCallback(async (title: string, sourceEntry?: string): Promise<string | undefined> => {
    if (!entry || !record) return undefined
    const allowedSource = ['meeting', 'manuscript', 'topic', 'literature', 'project']
    const source = allowedSource.includes(record.kind) ? { kind: record.kind, id: record.id } : undefined
    try {
      const created = (await callInstanceCapability(entry.caller, 'widget-board:records.write', {
        op: 'create',
        record: {
          kind: 'action',
          title,
          status: 'todo',
          ...(source ? { source } : {}),
          ...(sourceEntry ? { sourceEntry } : {}),
        },
      })) as RecordWriteResult
      setStatus(t('已创建关联行动项', 'Action item created'))
      return created.record.id
    } catch (error: unknown) {
      setFailure(error instanceof Error ? error.message : String(error))
      return undefined
    }
  }, [entry, record, zh])

  const lookupDoi = useCallback(async (doi: string): Promise<void> => {
    if (!entry || !draft) return
    const origin = entry
    setDoiStatus(t('正在查询 Crossref…', 'Looking up Crossref…'))
    try {
      const res = (await callInstanceCapability(entry.caller, 'literature.doi', { doi })) as {
        status: string
        candidates?: Array<{ title?: string, authors?: string[], venue?: string, year?: number, url?: string, doi?: string }>
        reason?: string
      }
      if (activeEntry.current !== origin) return
      if (res.status === 'ready' && res.candidates?.[0]) {
        const hit = res.candidates[0]
        const updates: Record<string, unknown> = {}
        if (!String(draft.title ?? '').trim() && hit.title) updates.title = hit.title
        if (!String(draft.authors ?? '').trim() && hit.authors?.length) updates.authors = hit.authors.join(', ')
        if (!String(draft.venue ?? '').trim() && hit.venue) updates.venue = hit.venue
        if (!draft.year && hit.year) updates.year = hit.year
        if (!String(draft.url ?? '').trim() && hit.url) updates.url = hit.url
        if (hit.doi) updates.doi = hit.doi
        patchDraft(updates)
        setDoiStatus(t('已从 Crossref 补全空字段，记得点击保存。', 'Filled empty fields from Crossref; remember to save.'))
      } else {
        setDoiStatus(res.reason || t('未查到该 DOI 的元数据。', 'No metadata found for this DOI.'))
      }
    } catch (error: unknown) {
      setDoiStatus(error instanceof Error ? error.message : String(error))
    }
  }, [draft, entry, patchDraft, zh])

  if (!entry) return null

  const remember = (): DrawerEntry => {
    const scroll = bodyRef.current?.scrollTop ?? 0
    if (entry.mode === 'view') return { ...entry, scroll }
    const key = entry.id ?? entry.kind
    if (draft && dirty) drafts.current.set(key, { draft, record })
    const location = { tab: positions.current.get(key)?.tab ?? entry.tab, scroll }
    positions.current.set(key, location)
    return { ...entry, ...location }
  }

  const navigateTo = (ref: RecordRef, mode: RecordOpenMode = 'view'): void => {
    if (saving) return
    const currentEntry = remember()
    const position = mode === 'edit' ? positions.current.get(ref.id) : undefined
    setStack((current) => [
      ...current.slice(0, -1),
      currentEntry,
      { kind: ref.kind, id: ref.id, mode, caller: entry.caller, scroll: 0, ...position },
    ])
  }

  const switchMode = (nextMode: 'view' | 'edit'): void => {
    const currentEntry = remember()
    const position = nextMode === 'edit' ? positions.current.get(entry.id ?? entry.kind) : undefined
    setStack(current => [...current.slice(0, -1), { ...currentEntry, mode: nextMode, scroll: 0, ...position }])
  }

  const box = rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : { inset: 0 }
  const kindLabel = zh ? KIND_TITLES[entry.kind].zh : KIND_TITLES[entry.kind].en
  const dialogTitle = entry.mode === 'view'
    ? t('记录来源详情', 'Record source details')
    : entry.mode === 'create'
      ? `${t('新建', 'New')} ${kindLabel}`
      : `${t('编辑', 'Edit')} ${kindLabel}`
  const trashed = Boolean(record?.deletedAt)
  const formDisabled = saving || trashed
  const showRelations = entry.mode !== 'view' && RELATION_KINDS.includes(entry.kind)
  const related = Array.isArray(draft?.related) ? (draft!.related as RecordRef[]) : []

  return (
    <div className="dsh-scholar-board__record-layer" style={box}>
      <div className="dsh-scholar-board__record-backdrop" onClick={requestClose} />
      <div
        className="dsh-scholar-board__record-panel"
        data-dsh-scholar-board-record-drawer=""
        data-mode={entry.mode}
        data-kind={entry.kind}
        role="dialog"
        aria-modal="true"
        aria-label={dialogTitle}
        tabIndex={-1}
        ref={panelRef}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            requestClose()
            return
          }
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's' && entry.mode !== 'view') {
            event.preventDefault()
            void saveRecord()
            return
          }
          if (event.key === 'Tab') {
            const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>(
              'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
            ) ?? [])]
            const nodes = focusable.filter(node => node.getClientRects().length > 0)
            const first = nodes[0]
            const last = nodes.at(-1)
            if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
              event.preventDefault()
              last?.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault()
              first?.focus()
            }
          }
        }}
      >
        <header className="dsh-scholar-board__drawer-header">
          <div className="dsh-scholar-board__drawer-header-left">
            <span className="dsh-scholar-board__drawer-kind">{kindLabel}</span>
            <strong>{dialogTitle}</strong>
          </div>
          <div className="dsh-scholar-board__drawer-header-actions">
            {stack.length > 1 ? (
              <button type="button" className="dsh-scholar-board__drawer-btn" disabled={saving} onClick={() => { remember(); setStack((c) => c.slice(0, -1)) }}>
                {t('返回', 'Back')}
              </button>
            ) : null}
            {entry.mode === 'view' && record && !trashed ? (
              <button type="button" className="dsh-scholar-board__drawer-btn" onClick={() => switchMode('edit')}>
                {drafts.current.has(entry.id ?? entry.kind) ? t('继续编辑', 'Resume editing') : t('编辑', 'Edit')}
              </button>
            ) : null}
            {entry.mode === 'edit' && record ? (
              <button type="button" className="dsh-scholar-board__drawer-btn" disabled={saving} onClick={() => switchMode('view')}>
                {t('查看详情', 'View')}
              </button>
            ) : null}
            <button type="button" className="dsh-scholar-board__drawer-btn" onClick={requestClose}>
              {t('关闭', 'Close')}
            </button>
          </div>
        </header>

        <div className="dsh-scholar-board__record-body" ref={bodyRef}>
          {loading ? <p className="dsh-scholar-board__drawer-hint" role="status">{t('读取中…', 'Loading…')}</p> : null}

          {confirmClose ? (
            <div className="dsh-scholar-board__drawer-banner" role="alert">
              <span>{t('有未保存的修改，确定关闭抽屉吗？', 'You have unsaved changes. Close drawer?')}</span>
              <div className="dsh-scholar-board__drawer-footer-group">
                <button type="button" className="dsh-scholar-board__drawer-btn" onClick={() => setConfirmClose(false)}>
                  {t('继续编辑', 'Keep editing')}
                </button>
                <button type="button" className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--danger" onClick={closeImmediately}>
                  {t('放弃并关闭', 'Discard & close')}
                </button>
              </div>
            </div>
          ) : null}

          {failure ? (
            <div className="dsh-scholar-board__drawer-banner" role="alert">
              <span className="dsh-scholar-board__drawer-error">
                {entry.mode === 'view' ? t('读取失败：', 'Read failed: ') : ''}{failure}
              </span>
              <div className="dsh-scholar-board__drawer-footer-group">
                {entry.mode === 'view' || !draft || conflict ? (
                  <button type="button" className="dsh-scholar-board__drawer-btn" onClick={() => {
                    if (conflict && !window.confirm(t('丢弃当前草稿并载入最新记录？', 'Discard edits and reload?'))) return
                    if (conflict) drafts.current.delete(entry.id ?? entry.kind)
                    setGeneration(v => v + 1)
                  }}>
                    {conflict ? t('载入最新', 'Load latest') : t('重试', 'Retry')}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {!loading && entry.mode !== 'create' && !failure && !record ? (
            <p className="dsh-scholar-board__drawer-hint">{t('来源缺失；原关联仍保留。', 'Source missing; the original link is retained.')}</p>
          ) : null}

          {!loading && entry.mode === 'view' && record ? (
            <DrawerView
              record={record}
              outgoing={outgoing}
              incoming={incoming}
              hasMoreIncoming={offset !== undefined}
              onNavigate={(ref) => navigateTo(ref, 'view')}
              onMoreIncoming={() => {
                if (offset === undefined || !entry.id) return
                const current = entry
                void readRecords(entry.caller, {
                  references: { kind: entry.kind, id: entry.id },
                  includeArchived: true,
                  includeTrashed: true,
                  offset,
                }).then((page) => {
                  if (current !== activeEntry.current) return
                  setIncoming((rows) => [...rows, ...page.records.filter((r) => !rows.some((row) => row.id === r.id))])
                  setOffset(page.nextOffset)
                }, (error) => {
                  if (current === activeEntry.current) setFailure(error instanceof Error ? error.message : String(error))
                })
              }}
              onReload={() => setGeneration((v) => v + 1)}
              zh={zh}
            />
          ) : null}

          {!loading && entry.mode !== 'view' && draft ? (
            <>
              {trashed ? (
                <div className="dsh-scholar-board__drawer-banner">
                  <span>{t('该记录位于回收站中，先恢复再编辑。', 'This record is in trash. Restore it before editing.')}</span>
                </div>
              ) : null}
              {renderKindEditor(entry.kind, {
                draft,
                tab: entry.tab,
                onTabChange: rememberTab,
                patch: patchDraft,
                zh,
                disabled: formDisabled,
                caller: entry.caller,
                recordId: record?.id,
                savedRecord: record ?? undefined,
                onNewVersion: record?.kind === 'standard' && !formDisabled && !dirty
                  && !stack.some(row => row.mode === 'create' && row.kind === 'standard') ? () => {
                    setDraft(null)
                    setStack([...stack.slice(0, -1), {
                      kind: 'standard', mode: 'create', caller: entry.caller, scroll: 0, prefill: newStandardVersion(record),
                    }])
                  } : undefined,
                onCreateAction: record && (entry.kind !== 'meeting' || !dirty) ? createLinkedAction : undefined,
                onOpenRecord: (ref, mode) => navigateTo(ref, mode ?? 'view'),
                onLookupDoi: entry.kind === 'literature' ? lookupDoi : undefined,
                doiStatus,
              })}
              {showRelations ? (
                <DrawerRelations
                  caller={entry.caller}
                  selfRef={record ? { kind: record.kind, id: record.id } : undefined}
                  related={related}
                  onChange={(next) => patchDraft({ related: next })}
                  disabled={formDisabled}
                  zh={zh}
                  onOpen={(ref) => navigateTo(ref, 'view')}
                />
              ) : null}
            </>
          ) : null}
        </div>

        {entry.mode !== 'view' && draft ? (
          <footer className="dsh-scholar-board__drawer-footer">
            <div className="dsh-scholar-board__drawer-footer-group">
              {record && !record.deletedAt ? (
                record.archived ? (
                  <button type="button" className="dsh-scholar-board__drawer-btn" disabled={dirty || saving} onClick={() => void runLifecycle('restore')}>
                    {t('恢复', 'Restore')}
                  </button>
                ) : (
                  <button type="button" className="dsh-scholar-board__drawer-btn" disabled={dirty || saving} onClick={() => void runLifecycle('archive')}>
                    {t('归档', 'Archive')}
                  </button>
                )
              ) : null}
              {record && record.deletedAt ? (
                <button type="button" className="dsh-scholar-board__drawer-btn" disabled={dirty || saving} onClick={() => void runLifecycle('restore')}>
                  {t('从回收站恢复', 'Restore')}
                </button>
              ) : null}
              {record && !record.deletedAt ? (
                <button type="button" className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--danger" disabled={dirty || saving} onClick={() => void runLifecycle('trash')}>
                  {t('回收站', 'Trash')}
                </button>
              ) : null}
            </div>
            <div className="dsh-scholar-board__drawer-footer-group">
              {dirty && !status && <span className="dsh-scholar-board__drawer-hint">{t('未保存', 'Unsaved')}</span>}
              {status ? <span className="dsh-scholar-board__drawer-hint" role="status">{status}</span> : null}
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--primary"
                data-action="save"
                disabled={formDisabled}
                onClick={() => void saveRecord()}
              >
                {saving ? t('保存中…', 'Saving…') : t('保存', 'Save')}
              </button>
            </div>
          </footer>
        ) : null}
      </div>
    </div>
  )
}

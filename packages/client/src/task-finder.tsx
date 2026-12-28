import { useContext, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { RECORDS_LIMITS } from '@dsh-scholar-board/contracts'
import type { BoardInstance, RecordsView, WidgetSummary } from '@dsh-scholar-board/contracts'
import { isChinese } from './copy'
import { invokeCapability } from './invoke-capability'
import { callInstanceCapability } from './snapshot'
import { ToolNavigation } from './task-navigation'
import { toolDestinations } from './tool-catalog'
import { TaskIcon, taskStyle } from './task-card'
import { destinations, recordDestination } from './task-destinations'
import type { Destination } from './task-destinations'

interface FinderProps {
  instance?: BoardInstance
  widget?: WidgetSummary
  available: Set<string>
  locate: (task: string, widget: string, section?: string) => void
}

export function TaskFinder({ instance, widget, available, locate }: FinderProps): ReactNode {
  const tools = useContext(ToolNavigation)
  const zh = isChinese()
  const label = zh ? '查找功能或记录' : 'Find tools or records'
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [picker, setPicker] = useState<Extract<Destination, { type: 'pick' }>>()
  const [index, select] = useState(0)
  const [page, setPage] = useState<RecordsView>()
  const [offset, setOffset] = useState(0)
  const [attempt, retry] = useState(0)
  const [failure, setFailure] = useState('')
  const search = query.trim()
  const shortcuts = picker && !page ? [] : destinations(search, available, zh, picker)
    .filter(item => instance || item.type === 'navigate')
  const utilities = tools && open && !picker && (search || !instance)
    ? toolDestinations(search, tools.board, tools.widgets, zh) : []
  const recent = !search && !picker
  const records = (page?.records ?? []).slice(0, recent ? 5 : undefined)
    .map(record => recordDestination(record, zh, picker?.tab))
  const options = picker ? [...records, ...shortcuts] : [...shortcuts, ...utilities, ...records]
  const kind = picker?.kind

  function change(text: string) {
    setQuery(text)
    setPage(undefined)
    setOffset(0)
    setFailure('')
    select(0)
  }
  function show() {
    change('')
    setPicker(undefined)
    setOpen(true)
  }
  function back() {
    if (picker) {
      show()
      input.current?.focus()
    } else {
      setOpen(false)
      trigger.current?.focus({ preventScroll: true })
    }
  }

  useEffect(() => {
    const shell = trigger.current?.closest<HTMLElement>('.dsh-scholar-board')
    function shortcut(event: KeyboardEvent) {
      if (open || event.defaultPrevented || event.isComposing || event.key !== '/' ||
        event.metaKey || event.altKey || event.ctrlKey || !(event.target instanceof HTMLElement) ||
        event.target.closest('input,textarea,select,[contenteditable],[role="dialog"]')) return
      event.preventDefault()
      show()
    }
    shell?.addEventListener('keydown', shortcut)
    return () => shell?.removeEventListener('keydown', shortcut)
  }, [open])

  useEffect(() => {
    if (!open) return
    input.current?.focus({ preventScroll: true })
    function outside(event: Event) {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    function blur() { setOpen(false) }
    window.addEventListener('blur', blur)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
      window.removeEventListener('blur', blur)
    }
  }, [open])

  useEffect(() => {
    if (!open || !instance) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = window.setTimeout(async () => {
      try {
        const result = await callInstanceCapability(instance.id, 'widget-board:records.read',
          { kind, search: search || undefined, offset }, signal) as RecordsView
        if (!signal.aborted) setPage(result)
      } catch (error) {
        if (!signal.aborted) setFailure(error instanceof Error ? error.message : String(error))
      }
    }, search ? 160 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, instance?.id, kind, query, offset, attempt])

  useEffect(() => {
    if (open) panel.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [id, index, open, page, query])

  async function choose(item: typeof options[number]) {
    if (item.type === 'tool') {
      if (!tools || tools.busy) return
      setOpen(false)
      tools.open(item.group, item.widget, item.combine ? 'combine' : undefined)
      return
    }
    if (item.type === 'pick') {
      change('')
      setPicker(item)
      input.current?.focus()
      return
    }
    if (item.type === 'navigate') {
      setOpen(false)
      locate(item.task, item.widget, item.section)
      return
    }
    if (!instance || !widget) return
    trigger.current?.focus({ preventScroll: true })
    try {
      await invokeCapability({
        instance, widget, frame: null, signal: new AbortController().signal, preview: false, detached: false,
        capability: 'widget-board:records.open',
        args: { kind: item.kind, id: item.id, tab: item.tab, mode: item.kind === 'template' ? 'view' : item.id ? 'edit' : 'create' },
      })
      setOpen(false)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error))
      input.current?.focus()
    }
  }

  return (
    <>
      <button type="button" ref={trigger} className="dsh-scholar-board__find" aria-expanded={open}
        aria-label={label} aria-keyshortcuts="/" onClick={() => open ? setOpen(false) : show()}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="M15 15l6 6" />
        </svg><span>{label}</span><kbd>/</kbd>
      </button>
      {open && <section className="dsh-scholar-board__finder" ref={panel} aria-label={label}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          back()
        }}>
        <header>
          {picker && <button type="button" onClick={back}>{zh ? '← 返回' : '← Back'}</button>}
          <input ref={input} role="combobox" value={query} aria-label={label} aria-expanded="true"
            aria-controls={id} aria-autocomplete="list" autoComplete="off" maxLength={RECORDS_LIMITS.searchLength}
            aria-activedescendant={options[index] ? id + '-' + index : undefined}
            placeholder={picker ? (zh ? '选择' : 'Select ') + picker.hint + ' · ' + picker.title :
              (zh ? '搜索记录，或试试“进度回顾”“实验比较”' : 'Search records or try “Progress review”')}
            onChange={event => change(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing || !options[index]) return
              if (event.key === 'Enter') {
                event.preventDefault()
                void choose(options[index])
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                select((index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
              }
            }} />
          <button type="button" aria-label={zh ? '关闭查找' : 'Close search'}
            onClick={() => { setOpen(false); trigger.current?.focus() }}>×</button>
        </header>
        <ul id={id} role="listbox" aria-label={label}>
          {options.map((item, i) => (
            <li key={i} id={id + '-' + i} role="option" aria-selected={i === index} style={taskStyle(item.task)}
              onMouseDown={event => event.preventDefault()} onClick={() => void choose(item)}>
              <TaskIcon id={item.task} />
              <span>{item.title}</span>
              <small>{item.type === 'open' && item.id && recent ? (zh ? '最近 · ' : 'Recent · ') : ''}{item.hint}</small>
            </li>
          ))}
        </ul>
        {failure ? <footer role="alert">{failure}<button type="button" onClick={() => {
          setFailure('')
          retry(n => n + 1)
          input.current?.focus()
        }}>{zh ? '重试' : 'Retry'}</button></footer> : instance && !page ?
          <footer role="status">{zh ? '正在查找记录…' : 'Searching records…'}</footer> :
          !options.length ? <footer role="status">{zh ? '没有匹配的功能或活跃记录' : 'No matching tools or active records'}</footer> :
          !recent && page && (offset || page.nextOffset !== undefined) ? <footer>
            {offset + 1}–{offset + records.length} / {page.total}
            <button type="button" onClick={() => {
              select(0)
              setPage(undefined)
              setOffset(page.nextOffset ?? 0)
              input.current?.focus()
            }}>{page.nextOffset === undefined ? (zh ? '返回首页' : 'First page') : (zh ? '下一页' : 'Next page')}</button>
          </footer> : null}
      </section>}
    </>
  )
}

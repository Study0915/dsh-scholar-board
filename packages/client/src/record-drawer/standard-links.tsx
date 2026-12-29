import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { RECORDS_LIMITS } from '@dsh-scholar-board/contracts'
import type { DomainRecord, ProjectRecord, StandardSection } from '@dsh-scholar-board/contracts'
import { readRecords, sourceCaption, useSources } from './drawer-sources'
import { KIND_TITLES, requirementCaption } from './types'
import type { EditorSectionProps } from './types'

type LinkProps = Pick<EditorSectionProps, 'caller' | 'zh' | 'disabled' | 'onOpenRecord'>
type Choice = { id: string, label: string }

export function projectChoices(project?: ProjectRecord) {
  const requirements = (project?.requirements ?? []).map(item => ({
    id: item.id, label: requirementCaption(item),
  }))
  const deliverables = (project?.deliverables ?? []).map(item => ({
    id: item.id, label: item.name + ' · ' + item.version,
  }))
  return { requirements, deliverables }
}

function ChoiceField({ field, label, value, options, disabled, zh, unavailable, onChange }: {
  field: string
  label: string
  value?: string
  options: Choice[]
  disabled: boolean
  zh: boolean
  unavailable?: string
  onChange: (id?: string) => void
}): ReactNode {
  return (
    <label className="dsh-scholar-board__drawer-field">
      <span className="dsh-scholar-board__drawer-label">{label}</span>
      <select className="dsh-scholar-board__drawer-select" data-field={field} disabled={disabled}
        value={value ?? ''} onChange={event => onChange(event.target.value || undefined)}>
        <option value="">{zh ? '未关联' : 'Not linked'}</option>
        {value && !options.some(item => item.id === value) && (
          <option value={value}>{unavailable ?? (zh ? '来源缺失' : 'Source missing')}</option>
        )}
        {options.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
    </label>
  )
}

function RecordChoice({ kind, value, linked, unavailable, onChange, caller, zh, disabled, onOpenRecord }: LinkProps & {
  kind: 'project' | 'research' | 'run'
  value?: string
  linked?: DomainRecord
  unavailable?: string
  onChange: (id?: string) => void
}): ReactNode {
  const [search, setSearch] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [offset, setOffset] = useState(0)
  const [rows, setRows] = useState<DomainRecord[]>([])
  const [next, setNext] = useState<number>()
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const label = KIND_TITLES[kind][zh ? 'zh' : 'en']
  useEffect(() => {
    const controller = new AbortController()
    setState('loading')
    void readRecords(caller, { kind, search: search.trim(), offset }, controller.signal).then(page => {
      if (controller.signal.aborted) return
      setRows(current => offset === 0 ? page.records : [...current, ...page.records.filter(row => !current.some(r => r.id === row.id))])
      setNext(page.nextOffset)
      setState('ready')
    }, () => {
      if (!controller.signal.aborted) setState('failed')
    })
    return () => controller.abort()
  }, [caller, kind, search, offset, refresh])
  const options = rows.map(row => ({ id: row.id, label: row.title }))
  if (linked && !options.some(o => o.id === value)) options.unshift({ id: linked.id, label: sourceCaption(linked, zh) })
  return (
    <div className="dsh-scholar-board__drawer-field">
      {(search || next !== undefined || rows.length > 30) && (
        <input type="search" className="dsh-scholar-board__drawer-input" value={search}
          aria-label={(zh ? '搜索' : 'Search ') + label} placeholder={zh ? '输入关键词筛选' : 'Filter by keyword'}
          maxLength={RECORDS_LIMITS.searchLength} disabled={disabled}
          onChange={event => { setSearch(event.target.value); setOffset(0) }} />
      )}
      <div className="dsh-scholar-board__standard-choice">
        <ChoiceField field={kind + 'Id'} label={label} value={value} options={options} disabled={disabled || state !== 'ready'}
          zh={zh} unavailable={unavailable} onChange={onChange} />
        {linked && <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled}
          aria-label={(zh ? '查看' : 'View ') + label} onClick={() => onOpenRecord?.({ kind, id: linked.id })}>
          {zh ? '查看' : 'View'}
        </button>}
        {state === 'failed' ? <button type="button" className="dsh-scholar-board__drawer-btn"
          onClick={() => setRefresh(n => n + 1)}>{zh ? '读取失败，重试' : 'Failed. Retry'}</button>
          : next !== undefined && <button type="button" className="dsh-scholar-board__drawer-btn"
            disabled={state === 'loading'} onClick={() => setOffset(next)}>{zh ? '更多' : 'More'}</button>}
      </div>
      {state === 'loading' && <span className="dsh-scholar-board__drawer-hint" role="status">{zh ? '读取中…' : 'Loading…'}</span>}
      {state === 'ready' && !rows.length && !linked && <span className="dsh-scholar-board__drawer-hint">
        {search ? (zh ? '没有匹配的记录' : 'No matches') : (zh ? '暂无记录，可稍后关联' : 'No records. Link later.')}
      </span>}
    </div>
  )
}

export function SectionLinks({ section, update, ...props }: LinkProps & {
  section: StandardSection
  update: (patch: Partial<StandardSection>) => void
}): ReactNode {
  const { caller, zh, disabled } = props
  const { projectId, requirementId, deliverableId, researchId, runId } = section
  const [refresh, setRefresh] = useState(0)
  const ids = [projectId, researchId, runId].filter((id): id is string => !!id)
  const { resolved, resolving, resolveFailed } = useSources(caller, ids, refresh)
  const project = resolved.get('project:' + projectId)
  const { requirements, deliverables } = projectChoices(project?.kind === 'project' ? project : undefined)
  const unavailable = resolving ? (zh ? '读取中…' : 'Loading…') : resolveFailed ? (zh ? '读取失败' : 'Read failed') : undefined
  return (
    <div className="dsh-scholar-board__drawer-form">
      <div className="dsh-scholar-board__drawer-section-head">
        <strong className="dsh-scholar-board__drawer-section-title">{zh ? '关联依据' : 'Linked evidence'}</strong>
        {resolveFailed && <button type="button" className="dsh-scholar-board__drawer-btn" onClick={() => setRefresh(n => n + 1)}>
          {zh ? '来源读取失败，重试' : 'Sources unavailable. Retry'}
        </button>}
      </div>
      <RecordChoice {...props} kind="project" value={projectId} linked={project} unavailable={unavailable}
        onChange={id => update({ projectId: id, requirementId: undefined, deliverableId: undefined })} />
      {projectId && <div className="dsh-scholar-board__drawer-row-2">
        <ChoiceField label={zh ? '项目需求' : 'Requirement'} field="requirementId" options={requirements} value={requirementId}
          zh={zh} disabled={disabled || !!unavailable} unavailable={unavailable} onChange={id => update({ requirementId: id })} />
        <ChoiceField label={zh ? '交付物' : 'Deliverable'} field="deliverableId" options={deliverables} value={deliverableId}
          zh={zh} disabled={disabled || !!unavailable} unavailable={unavailable} onChange={id => update({ deliverableId: id })} />
      </div>}
      <RecordChoice {...props} kind="research" value={researchId} linked={resolved.get('research:' + researchId)}
        unavailable={unavailable} onChange={id => update({ researchId: id })} />
      <RecordChoice {...props} kind="run" value={runId} linked={resolved.get('run:' + runId)}
        unavailable={unavailable} onChange={id => update({ runId: id })} />
    </div>
  )
}

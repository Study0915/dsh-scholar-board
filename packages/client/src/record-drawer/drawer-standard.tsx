import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { isOpenableUrl, RECORDS_LIMITS } from '@dsh-scholar-board/contracts'
import type { MaterialRef, StandardChange, StandardSection } from '@dsh-scholar-board/contracts'
import { MaterialsEditor, TextAreaField, TextField } from './drawer-fields'
import { sourceCaption, useSources } from './drawer-sources'
import { EditorPages } from './editor-pages'
import { SectionLinks } from './standard-links'
import type { EditorSectionProps } from './types'
import { todayIsoDate, uid } from './types'

const directories = [
  ['3GPP', 'https://www.3gpp.org/specifications-technologies/specifications-by-series'],
  ['IEEE', 'https://standards.ieee.org/'],
  ['ETSI', 'https://www.etsi.org/standards-search'],
] as const

function SourceField({ label, field, value, onChange, disabled, zh }: {
  label: string
  field: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  zh: boolean
}): ReactNode {
  const url = value.trim()
  return (
    <div className="dsh-scholar-board__standard-choice">
      <TextField type="url" fieldAttr={field} label={label} value={value}
        placeholder="https://…" disabled={disabled} onChange={onChange} />
      {isOpenableUrl(url) && <a className="dsh-scholar-board__drawer-link"
        href={url} target="_blank" rel="noopener noreferrer">{zh ? '打开来源 ↗' : 'Open source ↗'}</a>}
    </div>
  )
}

function VersionFields({ draft, patch, zh, disabled, recordId, onNewVersion, caller, onOpenRecord }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string) => zh ? cn : en
  const previous = typeof draft.previousId === 'string' ? draft.previousId : ''
  const [refresh, setRefresh] = useState(0)
  const { resolved, resolving, resolveFailed } = useSources(caller, previous ? [previous] : [], refresh)
  const source = resolved.get('standard:' + previous)
  const locked = disabled || !!recordId
  const { versionLength, standardIdentifierLength } = RECORDS_LIMITS
  const field = (name: string, label: string, placeholder: string, maxLength: number, readOnly: boolean) =>
    <TextField label={label} value={String(draft[name] ?? '')} disabled={readOnly} fieldAttr={name}
      placeholder={readOnly ? '—' : placeholder} maxLength={maxLength} onChange={value => patch({ [name]: value })} />

  return (
    <div className="dsh-scholar-board__drawer-form">
      {previous && <div className="dsh-scholar-board__drawer-banner">
        <strong>{t('前一版本', 'Previous version')}</strong>
        {source ? <button type="button" className="dsh-scholar-board__drawer-rel-open"
          onClick={() => onOpenRecord?.({ kind: 'standard', id: previous })}>{sourceCaption(source, zh)} ↗</button>
          : resolveFailed ? <button type="button" className="dsh-scholar-board__drawer-btn" onClick={() => setRefresh(n => n + 1)}>
            {t('来源读取失败，重试', 'Source unavailable. Retry')}
          </button> : resolving ? t('读取中…', 'Loading…') : t('来源缺失', 'Source missing')}
        {!recordId && <span>{t('核查新版对设计的影响。旧版的条款和变更请求保留在原记录。', 'Check the impact on your design. Clauses and change requests stay with the previous version.')}</span>}
      </div>}
      <div className="dsh-scholar-board__drawer-section-head">
        <span className="dsh-scholar-board__drawer-hint">{recordId
          ? t('已锁定版本信息。其他版本请单独登记。', 'Version details are locked. Register other versions separately.')
          : t('保存后将锁定组织、编号、Release 和版本号。', 'Saving locks the organization, number, release and version.')}</span>
        {recordId && <button type="button" data-action="new-version" className="dsh-scholar-board__drawer-btn"
          disabled={!onNewVersion} onClick={onNewVersion}>{t('登记新版', 'New version')}</button>}
      </div>
      <div className="dsh-scholar-board__drawer-row-2">
        {field('organization', t('组织 *', 'Organization *'), '3GPP', standardIdentifierLength, locked || !!previous)}
        {field('number', t('规范编号 *', 'Standard number *'), 'TS 38.211', standardIdentifierLength, locked || !!previous)}
        {field('release', 'Release', '18', versionLength, locked)}
        {field('version', t('版本号 *', 'Version *'), '18.2.0', versionLength, locked)}
        <TextField type="date" fieldAttr="publishedAt" label={t('发布日期', 'Publication date')} disabled={disabled}
          value={String(draft.publishedAt ?? '')} onChange={publishedAt => patch({ publishedAt })} />
        <TextField type="date" fieldAttr="checkedAt" label={t('核查日期', 'Checked on')} disabled={disabled}
          value={String(draft.checkedAt ?? '')} onChange={checkedAt => patch({ checkedAt })} />
      </div>
      <div className="dsh-scholar-board__drawer-section-head">
        <span className="dsh-scholar-board__drawer-hint">{draft.checkedAt
          ? t('核查日期仅适用于本版本。', 'The check applies to this version only.')
          : t('待核查 · 核对原文后填写日期。', 'Pending · Set a date after checking the source.')}</span>
        {!!draft.checkedAt && <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled}
          onClick={() => patch({ checkedAt: '' })}>{t('清除日期', 'Clear date')}</button>}
        <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled}
          onClick={() => patch({ checkedAt: todayIsoDate() })}>{t('今天已核查', 'Checked today')}</button>
      </div>
      <SourceField field="url" label={t('来源地址', 'Source URL')} value={String(draft.url ?? '')}
        zh={zh} disabled={disabled} onChange={url => patch({ url })} />
      <div className="dsh-scholar-board__standard-directories">
        <span className="dsh-scholar-board__drawer-label">{t('查询标准', 'Find standards')}</span>
        {directories.map(([name, url]) => <a key={name} className="dsh-scholar-board__drawer-link"
          href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}
      </div>
      <MaterialsEditor materials={Array.isArray(draft.materials) ? draft.materials as MaterialRef[] : []}
        onChange={materials => patch({ materials })} disabled={disabled} zh={zh} />
    </div>
  )
}

/** 每次只挂载当前条款的字段与选择器，整份草稿在抽屉中保留。 */
function Entries<T extends { id: string }>({ items, selected, select, name, title, placeholder, action, create, label,
  onChange, children, disabled, zh }: {
  items: T[]
  selected: string
  select: (id: string) => void
  name: string
  title: string
  placeholder: string
  action: string
  create: () => T
  label: (entry: T) => string
  onChange: (next: T[]) => void
  children: (entry: T, update: (patch: Partial<T>) => void) => ReactNode
  disabled: boolean
  zh: boolean
}): ReactNode {
  const target = useRef<HTMLDivElement>(null)
  const index = Math.max(0, items.findIndex(item => item.id === selected))
  const entry = items[index]
  const add = () => {
    const item = create()
    onChange([...items, item])
    select(item.id)
    requestAnimationFrame(() => target.current?.querySelector('input')?.focus())
  }
  return (
    <div className="dsh-scholar-board__drawer-form">
      <div className="dsh-scholar-board__drawer-section-head">
        <h3 className="dsh-scholar-board__drawer-section-title">{title} · {items.length}</h3>
        <button type="button" data-action={action} className="dsh-scholar-board__drawer-btn" onClick={add}
          disabled={disabled || items.length >= RECORDS_LIMITS.standardItems}>{zh ? '添加' + name : 'Add ' + name}</button>
      </div>
      {entry ? <>
        <select className="dsh-scholar-board__drawer-select" aria-label={(zh ? '选择' : 'Choose ') + name}
          value={entry.id} onChange={event => select(event.target.value)}>
          {items.map((item, i) => <option key={item.id} value={item.id}>
            {i + 1} · {label(item) || (zh ? '待填写' : 'Untitled')}
          </option>)}
        </select>
        <div className="dsh-scholar-board__drawer-form" ref={target} key={entry.id}>
          {children(entry, patch => onChange(items.map(item => item.id === entry.id ? { ...item, ...patch } : item)))}
        </div>
        <div className="dsh-scholar-board__drawer-section-head">
          <button type="button" className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--danger"
            disabled={disabled} onClick={() => {
              const next = items.filter(item => item.id !== entry.id)
              onChange(next)
              select(next[Math.min(index, next.length - 1)]?.id ?? '')
            }}>{zh ? '移除这条' + name : 'Remove ' + name}</button>
        </div>
      </> : <p className="dsh-scholar-board__drawer-banner">{placeholder}</p>}
    </div>
  )
}

export function StandardEditor(props: EditorSectionProps): ReactNode {
  const { draft, patch, zh, disabled, tab = 'basic', onTabChange } = props
  const t = (cn: string, en: string) => zh ? cn : en
  const sections: StandardSection[] = Array.isArray(draft.sections) ? draft.sections : []
  const changes: StandardChange[] = Array.isArray(draft.changes) ? draft.changes : []
  const [page, setPage] = useState(tab.split(':')[0])
  const [sectionId, setSectionId] = useState(tab.startsWith('sections:') ? tab.slice(9) : '')
  const [changeId, setChangeId] = useState(tab.startsWith('changes:') ? tab.slice(8) : '')
  const note = { disabled, rows: 2, maxLength: RECORDS_LIMITS.standardText }
  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField label={t('标题 *', 'Title *')} value={String(draft.title ?? '')} fieldAttr="title-input"
        disabled={disabled} maxLength={RECORDS_LIMITS.titleLength} placeholder={t('标准或技术资料名称', 'Standard or document title')}
        onChange={title => patch({ title })} />
      <EditorPages initial={page} onSelect={id => {
        setPage(id)
        const selected = id === 'sections' ? sectionId : id === 'changes' ? changeId : ''
        onTabChange(selected ? id + ':' + selected : id)
      }} labels={[['basic', t('规范版本', 'Version')], ['sections', t('条款笔记', 'Clauses')], ['changes', t('变更请求', 'Change requests')]]}>
        <VersionFields {...props} />
        <Entries<StandardSection> items={sections} selected={sectionId} select={setSectionId} name={t('条款', 'clause')}
          title={t('条款笔记', 'Clauses')} action="add-section" disabled={disabled} zh={zh} label={item => item.location}
          placeholder={t('添加条款，记录段落、表格或公式的位置，关联采用它的设计和实验。', 'Add a clause to link a paragraph, table or formula to a design or experiment.')}
          create={() => ({ id: uid('section'), location: '' })} onChange={sections => patch({ sections })}>
          {(entry, update) => <>
            <TextField label={t('条款位置 *', 'Clause location *')} value={entry.location} fieldAttr="location"
              maxLength={RECORDS_LIMITS.locationLength} disabled={disabled} placeholder={t('如 5.3.1 节，表 2', 'e.g. § 5.3.1, Table 2')}
              onChange={location => update({ location })} />
            <TextAreaField {...note} label={t('个人理解', 'Understanding')} fieldAttr="understanding"
              value={entry.understanding ?? ''} onChange={understanding => update({ understanding })} />
            <TextAreaField {...note} label={t('适用设计', 'Design')} fieldAttr="design"
              value={entry.design ?? ''} onChange={design => update({ design })} />
            <TextAreaField {...note} label={t('待核查问题', 'Open questions')} fieldAttr="question"
              value={entry.question ?? ''} onChange={question => update({ question })} />
            {page === 'sections' && <SectionLinks {...props} section={entry} update={update} />}
          </>}
        </Entries>
        <Entries<StandardChange> items={changes} selected={changeId} select={setChangeId} name="CR" title={t('变更请求', 'Change requests')}
          action="add-change" disabled={disabled} zh={zh} label={item => item.number}
          placeholder={t('按 CR 编号记录变更内容和设计影响，核查后再登记新版本。', 'Track a change request by its CR number and assess its impact before registering a new version.')}
          create={() => ({ id: uid('cr'), number: '' })} onChange={changes => patch({ changes })}>
          {(entry, update) => <>
            <TextField label={t('CR 编号 *', 'CR number *')} fieldAttr="cr-number" value={entry.number} disabled={disabled}
              maxLength={RECORDS_LIMITS.standardIdentifierLength} onChange={number => update({ number })} />
            <TextAreaField {...note} label={t('变更摘要', 'Summary')} fieldAttr="summary" value={entry.summary ?? ''}
              onChange={summary => update({ summary })} />
            <TextAreaField {...note} label={t('影响评估', 'Impact')} fieldAttr="impact" value={entry.impact ?? ''}
              onChange={impact => update({ impact })} />
            <SourceField field="cr-url" label={t('CR 来源地址', 'CR URL')} value={String(entry.url ?? '')}
              zh={zh} disabled={disabled} onChange={url => update({ url: url || undefined })} />
          </>}
        </Entries>
      </EditorPages>
    </div>
  )
}

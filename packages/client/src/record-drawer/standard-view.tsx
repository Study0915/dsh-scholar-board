import type { ReactNode } from 'react'
import type { DomainRecord, RecordRef, StandardRecord } from '@dsh-scholar-board/contracts'
import { isOpenableUrl } from '@dsh-scholar-board/contracts'
import { sourceCaption } from './drawer-sources'
import { projectChoices } from './standard-links'
import { KIND_TITLES, standardEdition } from './types'

/** 条款与具体的需求、交付物一起显示，避免从记录级的关联列表猜测对应关系。 */
export function StandardView({ record, outgoing, onNavigate, zh }: {
  record: StandardRecord
  outgoing: DomainRecord[]
  onNavigate: (ref: RecordRef) => void
  zh: boolean
}): ReactNode {
  const t = (cn: string, en: string) => zh ? cn : en
  const missing = t('来源缺失', 'Source missing')
  const sources = new Map(outgoing.map(item => [item.kind + ':' + item.id, item]))
  function link(kind: RecordRef['kind'], id?: string) {
    if (!id) return null
    const found = sources.get(kind + ':' + id)
    const label = kind === 'standard' ? t('前一版本', 'Previous version') : KIND_TITLES[kind][zh ? 'zh' : 'en']
    return (
      <button type="button" className="dsh-scholar-board__drawer-rel-open" disabled={!found} onClick={() => onNavigate({ kind, id })}>
        <span className="dsh-scholar-board__drawer-rel-kind">{label}</span>
        <span>{found ? sourceCaption(found, zh) + ' ↗' : missing}</span>
      </button>
    )
  }
  function external(url?: string) {
    return url && isOpenableUrl(url) && <a className="dsh-scholar-board__drawer-link" href={url}
      target="_blank" rel="noopener noreferrer">{t('打开来源', 'Open source')} ↗ {new URL(url).hostname}</a>
  }
  function note(label: string, text?: string) {
    return text && <div className="dsh-scholar-board__drawer-dl-row"><dt>{label}</dt><dd>{text}</dd></div>
  }
  return (
    <div className="dsh-scholar-board__drawer-form">
      <section className="dsh-scholar-board__drawer-banner">
        <strong>{standardEdition(record)}</strong>
        <span>{record.publishedAt && t('发布于 ', 'Published ') + record.publishedAt + ' · '}
          {record.checkedAt ? t('核查于 ', 'Checked ') + record.checkedAt : t('待核查', 'Unchecked')}</span>
        {external(record.url)}
        {link('standard', record.previousId)}
      </section>
      {!!record.sections?.length && <section className="dsh-scholar-board__drawer-section">
        <h3 className="dsh-scholar-board__drawer-section-title">{t('条款笔记', 'Clauses')} · {record.sections.length}</h3>
        {record.sections.map(entry => {
          const project = sources.get('project:' + entry.projectId)
          const { requirements, deliverables } = projectChoices(project?.kind === 'project' ? project : undefined)
          return (
            <article key={entry.id} className="dsh-scholar-board__drawer-subcard">
              <strong>{entry.location}</strong>
              <dl className="dsh-scholar-board__drawer-dl">
                {note(t('个人理解', 'Understanding'), entry.understanding)}
                {note(t('适用设计', 'Design'), entry.design)}
                {note(t('待核查问题', 'Open questions'), entry.question)}
                {entry.requirementId && note(t('项目需求', 'Requirement'), requirements.find(row => row.id === entry.requirementId)?.label ?? missing)}
                {entry.deliverableId && note(t('交付物', 'Deliverable'), deliverables.find(row => row.id === entry.deliverableId)?.label ?? missing)}
              </dl>
              {link('project', entry.projectId)}
              {link('research', entry.researchId)}
              {link('run', entry.runId)}
            </article>
          )
        })}
      </section>}
      {!!record.changes?.length && <section className="dsh-scholar-board__drawer-section">
        <h3 className="dsh-scholar-board__drawer-section-title">{t('变更请求', 'Change requests')} · {record.changes.length}</h3>
        {record.changes.map(entry => (
          <article key={entry.id} className="dsh-scholar-board__drawer-subcard">
            <strong>{entry.number}</strong>
            <dl className="dsh-scholar-board__drawer-dl">
              {note(t('变更摘要', 'Summary'), entry.summary)}
              {note(t('影响评估', 'Impact'), entry.impact)}
            </dl>
            {external(entry.url)}
          </article>
        ))}
      </section>}
    </div>
  )
}

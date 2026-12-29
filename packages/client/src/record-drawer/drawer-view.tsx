/**
 * 记录抽屉的只读来源详情视图（D36）：展示字段摘要、材料、前向关联与反向引用，支持堆栈导航与切换编辑。
 */
import type { ReactNode } from 'react'
import type { DomainRecord, RecordRef } from '@dsh-scholar-board/contracts'
import { recordReferences } from '@dsh-scholar-board/contracts'
import { sourceCaption } from './drawer-sources'
import { StandardView } from './standard-view'
import { KIND_TITLES, VIEW_FIELD_LABELS, formatDueDisplay } from './types'

function RecordValue({ value, zh }: { value: unknown, zh: boolean }): ReactNode {
  if (value === undefined || value === null) return zh ? '未知' : 'Unknown'
  if (typeof value === 'object' && !Array.isArray(value)) {
    const asDue = formatDueDisplay(value)
    if (asDue !== '') return asDue
    const entries = Object.entries(value as Record<string, unknown>).filter(([key, val]) => key in VIEW_FIELD_LABELS && val !== undefined)
    if (entries.length === 0) return zh ? '未知' : 'Unknown'
    return (
      <dl className="dsh-scholar-board__drawer-nested-dl">
        {entries.map(([key, entry]) => (
          <div key={key}>
            <dt>{zh ? VIEW_FIELD_LABELS[key]!.zh : VIEW_FIELD_LABELS[key]!.en}</dt>
            <dd><RecordValue value={entry} zh={zh} /></dd>
          </div>
        ))}
      </dl>
    )
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return zh ? '无' : 'None'
    return (
      <ul className="dsh-scholar-board__drawer-val-list">
        {value.map((entry, index) => <li key={index}><RecordValue value={entry} zh={zh} /></li>)}
      </ul>
    )
  }
  return String(value)
}

export function DrawerView({
  record,
  outgoing,
  incoming,
  hasMoreIncoming,
  onNavigate,
  onMoreIncoming,
  onReload,
  zh,
}: {
  record: DomainRecord
  outgoing: DomainRecord[]
  incoming: DomainRecord[]
  hasMoreIncoming: boolean
  onNavigate: (ref: RecordRef) => void
  onMoreIncoming: () => void
  onReload: () => void
  zh: boolean
}): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const badge = (value: DomainRecord): string =>
    value.deletedAt ? t(' · 回收站', ' · Trash') : value.archived ? t(' · 已归档', ' · Archived') : ''
  const refs = record.kind === 'standard' ? record.related ?? [] : recordReferences(record)

  const linkRow = (ref: RecordRef, found?: DomainRecord): ReactNode => (
    <li key={`${ref.kind}:${ref.id}`} className="dsh-scholar-board__drawer-rel-item">
      <button type="button" className="dsh-scholar-board__drawer-rel-open" onClick={() => onNavigate(ref)}>
        <span className="dsh-scholar-board__drawer-rel-kind">
          {zh ? KIND_TITLES[ref.kind].zh : KIND_TITLES[ref.kind].en}
        </span>
        <span>{found ? sourceCaption(found, zh) : t('来源缺失', 'Source missing')}</span>
      </button>
    </li>
  )

  return (
    <div className="dsh-scholar-board__drawer-view">
      <h2 className="dsh-scholar-board__drawer-heading">
        {record.title}{badge(record)}
      </h2>
      {record.kind === 'standard' ? (
        <StandardView record={record} outgoing={outgoing} onNavigate={onNavigate} zh={zh} />
      ) : <dl className="dsh-scholar-board__drawer-dl">
        {Object.entries(record)
          .filter(([key, value]) => key !== 'title' && key in VIEW_FIELD_LABELS && value !== undefined && value !== '')
          .map(([key, value]) => (
            <div key={key} className="dsh-scholar-board__drawer-dl-row">
              <dt>{zh ? VIEW_FIELD_LABELS[key]!.zh : VIEW_FIELD_LABELS[key]!.en}</dt>
              <dd><RecordValue value={value} zh={zh} /></dd>
            </div>
          ))}
      </dl>}

      {record.kind !== 'member' && 'materials' in record && record.materials && record.materials.length > 0 ? (
        <section className="dsh-scholar-board__drawer-section">
          <h3 className="dsh-scholar-board__drawer-section-title">{t('材料', 'Materials')}</h3>
          <ul className="dsh-scholar-board__drawer-list">
            {record.materials.map((material) => (
              <li key={material.id} className="dsh-scholar-board__drawer-mat-row">
                {material.kind === 'local' ? (
                  <div>
                    <div className="dsh-scholar-board__drawer-mat-title">{material.title}</div>
                    <code className="dsh-scholar-board__drawer-mat-path">{material.path}</code>
                  </div>
                ) : (
                  <a href={material.url} target="_blank" rel="noopener noreferrer" className="dsh-scholar-board__drawer-link">
                    {material.title}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {(record.kind !== 'standard' || refs.length > 0) && <section className="dsh-scholar-board__drawer-section">
        <h3 className="dsh-scholar-board__drawer-section-title">{t('关联与来源', 'Relations and sources')}</h3>
        {refs.length > 0 ? (
          <ul className="dsh-scholar-board__drawer-rel-list">
            {refs.map((ref) => linkRow(ref, outgoing.find((item) => item.kind === ref.kind && item.id === ref.id)))}
          </ul>
        ) : (
          <p className="dsh-scholar-board__drawer-hint">{t('无前向关联。', 'No outgoing links.')}</p>
        )}
      </section>}

      <section className="dsh-scholar-board__drawer-section">
        <h3 className="dsh-scholar-board__drawer-section-title">{t('引用本记录', 'Incoming references')}</h3>
        {incoming.length > 0 ? (
          <ul className="dsh-scholar-board__drawer-rel-list">
            {incoming.map((item) => linkRow({ kind: item.kind, id: item.id }, item))}
          </ul>
        ) : (
          <p className="dsh-scholar-board__drawer-hint">{t('暂无其他记录引用。', 'No incoming references.')}</p>
        )}
        {hasMoreIncoming ? (
          <button type="button" className="dsh-scholar-board__drawer-btn" onClick={onMoreIncoming}>
            {t('更多引用', 'More references')}
          </button>
        ) : null}
      </section>

      <div className="dsh-scholar-board__drawer-view-foot">
        <button type="button" className="dsh-scholar-board__drawer-btn" onClick={onReload}>
          {t('重新读取', 'Reload')}
        </button>
      </div>
    </div>
  )
}

import { useRef } from 'react'
import type { ReactNode } from 'react'
import { RECORDS_LIMITS, type ProjectRequirement } from '@dsh-scholar-board/contracts'
import { SelectField, TextField } from './drawer-fields'
import { requirementCaption, uid, type EditorSectionProps } from './types'

const statuses = [
  { value: 'pending', zh: '待确认', en: 'Pending' },
  { value: 'confirmed', zh: '已确认', en: 'Confirmed' },
  { value: 'cancelled', zh: '已取消', en: 'Cancelled' },
]

/** 已保存的需求可能是标准条款引用的依据。新版本单独录入，原条目保留其身份与附加字段。 */
export function ProjectRequirements({ draft, savedRecord, patch, disabled, zh }:
  Pick<EditorSectionProps, 'draft' | 'savedRecord' | 'patch' | 'disabled' | 'zh'>): ReactNode {
  const t = (cn: string, en: string) => zh ? cn : en
  const rows: ProjectRequirement[] = Array.isArray(draft.requirements) ? draft.requirements : []
  const saved = new Set(savedRecord?.kind === 'project' ? savedRecord.requirements?.map(item => item.id) : [])
  const group = useRef<HTMLElement>(null)
  const add = () => {
    patch({ requirements: [...rows, { id: uid('req'), title: '', version: 'v1.0', status: 'pending' }] })
    requestAnimationFrame(() => group.current?.querySelector<HTMLInputElement>('div:last-child > label > [data-field="requirement-title"]')?.focus())
  }
  return (
    <section ref={group} className="dsh-scholar-board__drawer-section">
      <div className="dsh-scholar-board__drawer-section-head">
        <h4 className="dsh-scholar-board__drawer-section-title">{t('项目需求', 'Requirements')} · {rows.length}</h4>
        <button type="button" className="dsh-scholar-board__drawer-btn" data-action="add-requirement"
          disabled={disabled || rows.length >= RECORDS_LIMITS.projectRequirements} onClick={add}>
          {t('新增需求', 'Add requirement')}
        </button>
      </div>
      <p className="dsh-scholar-board__drawer-hint">
        {t('保存后可从标准条款关联需求。编号、标题和版本将保留，变更时请新增一条。',
          'Link saved requirements from standard clauses. Add a row for a new number, title or version.')}
      </p>
      {rows.map(row => {
        const update = (value: Partial<ProjectRequirement>) =>
          patch({ requirements: rows.map(item => item.id === row.id ? { ...item, ...value } : item) })
        const locked = saved.has(row.id)
        return (
          <div key={row.id} className="dsh-scholar-board__drawer-subcard">
            {locked ? <strong>{requirementCaption(row)}</strong> : <>
              <TextField fieldAttr="requirement-title" label={t('需求标题 *', 'Requirement *')} value={row.title}
                disabled={disabled} maxLength={RECORDS_LIMITS.titleLength} onChange={title => update({ title })} />
              <div className="dsh-scholar-board__drawer-row-2">
                <TextField fieldAttr="requirement-no" label={t('编号', 'Number')} value={row.no ?? ''} disabled={disabled}
                  maxLength={RECORDS_LIMITS.requirementNoLength} onChange={no => update({ no })} />
                <TextField fieldAttr="requirement-version" label={t('版本 *', 'Version *')} value={row.version} disabled={disabled}
                  maxLength={RECORDS_LIMITS.versionLength} onChange={version => update({ version })} />
              </div>
            </>}
            <div className="dsh-scholar-board__drawer-subcard-head">
              <SelectField label={t('确认状态', 'Status')} value={row.status} options={statuses} disabled={disabled}
                zh={zh} onChange={value => update({ status: value as ProjectRequirement['status'] })} />
              {!locked && <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled}
                onClick={() => patch({ requirements: rows.filter(item => item.id !== row.id) })}>{t('移除', 'Remove')}</button>}
            </div>
          </div>
        )
      })}
    </section>
  )
}

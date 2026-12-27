import { EditorPages } from './editor-pages'
/**
 * 文献记录抽屉表单（D36）：元信息、阅读阶段、DOI / arXiv 标识、逐条阅读记录（支持疑问转行动项）、理解与材料。
 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { MaterialRef, ReadingEntry } from '@dsh-scholar-board/contracts'
import { formatBibtex } from '@dsh-scholar-board/contracts'
import { DateField, MaterialsEditor, PillSelector, SelectField, TextAreaField, TextField } from './drawer-fields'
import type { EditorSectionProps } from './types'
import { LITERATURE_STAGES, inputToDue, todayIsoDate, uid } from './types'

const FORMAT_OPTIONS = [
  { value: '', zh: '未填', en: 'Not set' },
  { value: 'preprint', zh: '预印本', en: 'Preprint' },
  { value: 'published', zh: '正式发表', en: 'Published' },
  { value: 'other', zh: '其他', en: 'Other' },
] as const

export function LiteratureEditor({
  tab,
  onTabChange,
  draft,
  patch,
  zh,
  disabled,
  recordId,
  onCreateAction,
  onLookupDoi,
  doiStatus,
}: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const [bibStatus, setBibStatus] = useState('')
  const readings = Array.isArray(draft.reading) ? (draft.reading as ReadingEntry[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []
  const doi = typeof draft.doi === 'string' ? draft.doi : ''

  const copyBibtex = async (): Promise<void> => {
    const text = formatBibtex(draft)
    try {
      await navigator.clipboard.writeText(text)
      setBibStatus(t('已复制 BibTeX。', 'BibTeX copied.'))
    } catch {
      setBibStatus(t('复制失败，请检查剪贴板权限。', 'Copy failed; check clipboard permission.'))
    }
  }

  const updateReading = (id: string, changes: Partial<ReadingEntry>): void => {
    patch({ reading: readings.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)) })
  }

  const addReading = (): void => {
    const next: ReadingEntry = { id: uid('read'), at: inputToDue(todayIsoDate()), location: '', note: '' }
    patch({ reading: [...readings, next] })
  }

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('标题', 'Title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        placeholder={t('论文标题', 'Paper title')}
        onChange={(value) => patch({ title: value })}
      />

      <PillSelector
        label={t('阅读阶段（由你主动切换，不按笔记条数推断）', 'Reading stage (manual)')}
        value={String(draft.stage ?? 'queued')}
        options={LITERATURE_STAGES}
        disabled={disabled}
        zh={zh}
        onChange={(value) => patch({ stage: value })}
      />

      <EditorPages initial={tab ?? (recordId && draft.stage === 'reading' ? 'notes' : 'basic')} onSelect={onTabChange}
        labels={[['basic', t('书目信息', 'Bibliography')], ['notes', t('阅读笔记', 'Notes')], ['citation', t('引用与材料', 'Citation & files')]]}>
        <div className="dsh-scholar-board__drawer-form">
          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label={t('作者', 'Authors')}
              value={String(draft.authors ?? '')}
              disabled={disabled}
              placeholder={t('如 Zhang et al.', 'e.g. Zhang et al.')}
              onChange={(value) => patch({ authors: value })}
            />
            <TextField
              label={t('期刊或会议', 'Venue')}
              value={String(draft.venue ?? '')}
              disabled={disabled}
              placeholder={t('如 IEEE TCOM / Optica / NeurIPS', 'e.g. IEEE TCOM / Optica / NeurIPS')}
              onChange={(value) => patch({ venue: value })}
            />
          </div>

          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label={t('年份', 'Year')}
              type="number"
              value={draft.year === undefined || draft.year === null ? '' : String(draft.year)}
              disabled={disabled}
              placeholder="2026"
              onChange={(value) => {
                const parsed = Number.parseInt(value, 10)
                patch({ year: Number.isInteger(parsed) && parsed >= 1000 && parsed <= 3000 ? parsed : undefined })
              }}
            />
            <SelectField
              label={t('稿件类型', 'Paper type')}
              value={String(draft.format ?? '')}
              options={FORMAT_OPTIONS}
              disabled={disabled}
              zh={zh}
              onChange={(value) => patch({ format: value || undefined })}
            />
          </div>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <TextAreaField
            label={t('个人理解', 'My understanding')}
            value={String(draft.understanding ?? '')}
            disabled={disabled}
            rows={3}
            placeholder={t('核心思路、物理/数学前提与适用边界…', 'Core idea, assumptions, and boundaries…')}
            onChange={(value) => patch({ understanding: value })}
          />

          <TextAreaField
            label={t('疑问与待复现', 'Questions & to reproduce')}
            value={String(draft.questions ?? '')}
            disabled={disabled}
            rows={2}
            placeholder={t('尚未推通的公式、基线参数疑问或待验证假设…', 'Open derivations, baseline doubts, or items to reproduce…')}
            onChange={(value) => patch({ questions: value })}
          />

          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('阅读记录', 'Reading log')}</h4>
              <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled} onClick={addReading}>
                {t('记一条', 'Add entry')}
              </button>
            </div>
            {readings.map((entry) => (
              <div key={entry.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('位置（章节/公式/页码）', 'Location')}
                    value={entry.location ?? ''}
                    disabled={disabled}
                    placeholder={t('如 Sec. III / Eq.(12)', 'e.g. Sec. III / Eq.(12)')}
                    onChange={(value) => updateReading(entry.id, { location: value })}
                  />
                  <DateField
                    label={t('日期', 'Date')}
                    due={entry.at}
                    disabled={disabled}
                    onChange={(at) => updateReading(entry.id, { at })}
                  />
                </div>
                <TextAreaField
                  label={t('笔记与理解', 'Notes')}
                  value={entry.note ?? ''}
                  disabled={disabled}
                  rows={2}
                  onChange={(value) => updateReading(entry.id, { note: value })}
                />
                <TextField
                  label={t('疑问', 'Questions')}
                  value={entry.questions ?? ''}
                  disabled={disabled}
                  onChange={(value) => updateReading(entry.id, { questions: value })}
                />
                <div className="dsh-scholar-board__drawer-subcard-head">
                  {onCreateAction && recordId && !entry.actionId && (entry.questions ?? '').trim() !== '' ? (
                    <button
                      type="button"
                      className="dsh-scholar-board__drawer-btn"
                      disabled={disabled}
                      onClick={() => {
                        void onCreateAction(entry.questions!.trim(), entry.id).then((actionId) => {
                          if (actionId) updateReading(entry.id, { actionId })
                        })
                      }}
                    >
                      {t('疑问转为行动项', 'Create action')}
                    </button>
                  ) : (
                    <span className="dsh-scholar-board__drawer-hint">
                      {entry.actionId ? t('已关联行动项', 'Action linked') : ''}
                    </span>
                  )}
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ reading: readings.filter((r) => r.id !== entry.id) })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <div className="dsh-scholar-board__drawer-field">
            <span className="dsh-scholar-board__drawer-label">DOI</span>
            <div className="dsh-scholar-board__drawer-inline-add">
              <input
                className="dsh-scholar-board__drawer-input"
                value={doi}
                disabled={disabled}
                placeholder="10.1109/…"
                onChange={(event) => patch({ doi: event.target.value })}
              />
              {onLookupDoi ? (
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-btn"
                  disabled={disabled || !doi.trim()}
                  onClick={() => void onLookupDoi(doi.trim())}
                >
                  {t('查 Crossref', 'Lookup DOI')}
                </button>
              ) : null}
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                onClick={() => void copyBibtex()}
              >
                {t('复制 BibTeX', 'Copy BibTeX')}
              </button>
            </div>
            {doiStatus ? <span className="dsh-scholar-board__drawer-hint" role="status">{doiStatus}</span> : null}
            {bibStatus ? <span className="dsh-scholar-board__drawer-hint" role="status">{bibStatus}</span> : null}
          </div>

          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label="arXiv ID"
              value={String(draft.arxivId ?? '')}
              disabled={disabled}
              placeholder="2501.01234"
              onChange={(value) => patch({ arxivId: value })}
            />
            <TextField
              label={t('arXiv 版本', 'arXiv version')}
              value={String(draft.arxivVersion ?? '')}
              disabled={disabled}
              placeholder="v2"
              onChange={(value) => patch({ arxivVersion: value })}
            />
          </div>

          <TextField
            label={t('来源链接', 'Source URL')}
            type="url"
            value={String(draft.url ?? '')}
            disabled={disabled}
            placeholder="https://arxiv.org/abs/…"
            onChange={(value) => patch({ url: value })}
          />
          <MaterialsEditor
            materials={materials}
            onChange={(next) => patch({ materials: next })}
            disabled={disabled}
            zh={zh}
          />
        </div>
      </EditorPages>
    </div>
  )
}

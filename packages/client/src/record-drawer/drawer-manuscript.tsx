import { EditorPages } from './editor-pages'
/**
 * 小论文抽屉表单（D36）：阶段推进、目标刊会与截稿日期、图表目录、投稿轮次与审稿修回事项。
 */
import type { ReactNode } from 'react'
import type {
  ManuscriptFigure,
  MaterialRef,
  RevisionItem,
  SubmissionDecision,
  SubmissionRound,
} from '@dsh-scholar-board/contracts'
import { DateField, MaterialsEditor, PillSelector, SelectField, TextAreaField, TextField } from './drawer-fields'
import type { EditorSectionProps } from './types'
import { MANUSCRIPT_STAGES, inputToDue, todayIsoDate, uid } from './types'

const DECISIONS = [
  { value: 'pending', zh: '审稿中', en: 'Pending' },
  { value: 'minor', zh: '小修', en: 'Minor revision' },
  { value: 'major', zh: '大修', en: 'Major revision' },
  { value: 'accepted', zh: '接收', en: 'Accepted' },
  { value: 'rejected', zh: '拒稿', en: 'Rejected' },
  { value: 'withdrawn', zh: '撤稿', en: 'Withdrawn' },
  { value: 'transferred', zh: '转投', en: 'Transferred' },
] as const

const REVISION_STATUSES = [
  { value: 'todo', zh: '待改', en: 'To do' },
  { value: 'doing', zh: '处理中', en: 'Doing' },
  { value: 'done', zh: '已完成', en: 'Done' },
  { value: 'declined', zh: '不采纳', en: 'Declined' },
] as const

export function ManuscriptEditor({
  tab,
  onTabChange,
  draft,
  patch,
  zh,
  disabled,
  recordId,
  onCreateAction,
}: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const figures = Array.isArray(draft.figures) ? (draft.figures as ManuscriptFigure[]) : []
  const submissions = Array.isArray(draft.submissions) ? (draft.submissions as SubmissionRound[]) : []
  const revisions = Array.isArray(draft.revisions) ? (draft.revisions as RevisionItem[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  const addFigure = (): void => {
    const next: ManuscriptFigure = { id: uid('fig'), kind: 'figure', label: `Fig. ${figures.length + 1}`, title: '' }
    patch({ figures: [...figures, next] })
  }

  const addRound = (): void => {
    const next: SubmissionRound = {
      id: uid('round'),
      venue: String(draft.target ?? '').trim() || t('目标刊会', 'Venue'),
      decision: 'pending',
      submittedAt: inputToDue(todayIsoDate()),
    }
    patch({ submissions: [...submissions, next] })
  }

  const addRevision = (): void => {
    const roundId = submissions.at(-1)?.id
    if (!roundId) return
    const next: RevisionItem = { id: uid('rev'), roundId, feedback: '', status: 'todo' }
    patch({ revisions: [...revisions, next] })
  }

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('稿件标题', 'Manuscript title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />

      <EditorPages initial={tab} onSelect={onTabChange}
        labels={[['progress', t('写作进度', 'Progress')], ['figures', t('图表', 'Figures')], ['submission', t('投稿与修回', 'Submission & reviews')], ['materials', t('材料', 'Files')]]}>
        <div className="dsh-scholar-board__drawer-form">
          <PillSelector
            label={t('当前阶段', 'Stage')}
            value={String(draft.stage ?? 'idea')}
            options={MANUSCRIPT_STAGES}
            disabled={disabled}
            zh={zh}
            onChange={(value) => patch({ stage: value })}
          />

          <div className="dsh-scholar-board__drawer-row-2">
            <TextField
              label={t('目标刊会', 'Target venue')}
              value={String(draft.target ?? '')}
              disabled={disabled}
              placeholder={t('如 IEEE JSAC / Optica / ICML', 'e.g. IEEE JSAC / Optica / ICML')}
              onChange={(value) => patch({ target: value })}
            />
            <DateField
              label={t('投稿期限', 'Submission deadline')}
              due={draft.due}
              disabled={disabled}
              onChange={(due) => patch({ due })}
            />
          </div>

          <TextAreaField
            label={t('下一步推进', 'Next step')}
            value={String(draft.nextStep ?? '')}
            disabled={disabled}
            rows={2}
            placeholder={t('今天或本周最优先要补的一步…', 'Most immediate next step…')}
            onChange={(value) => patch({ nextStep: value })}
          />

          <TextAreaField
            label={t('当前阻碍', 'Blockers')}
            value={String(draft.blockers ?? '')}
            disabled={disabled}
            rows={2}
            onChange={(value) => patch({ blockers: value })}
          />

          <TextAreaField
            label={t('研究问题', 'Research question')}
            value={String(draft.question ?? '')}
            disabled={disabled}
            rows={2}
            onChange={(value) => patch({ question: value })}
          />
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('图表目录', 'Figures & tables')}</h4>
              <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled} onClick={addFigure}>
                {t('添加图表', 'Add figure')}
              </button>
            </div>
            {figures.map((fig) => (
              <div key={fig.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('编号', 'Label')}
                    value={fig.label}
                    disabled={disabled}
                    onChange={(value) => patch({ figures: figures.map((f) => (f.id === fig.id ? { ...f, label: value } : f)) })}
                  />
                  <TextField
                    label={t('标题', 'Title')}
                    value={fig.title}
                    disabled={disabled}
                    onChange={(value) => patch({ figures: figures.map((f) => (f.id === fig.id ? { ...f, title: value } : f)) })}
                  />
                </div>
                <TextField
                  label={t('图表结论', 'Conclusion')}
                  value={fig.conclusion ?? ''}
                  disabled={disabled}
                  onChange={(value) => patch({ figures: figures.map((f) => (f.id === fig.id ? { ...f, conclusion: value } : f)) })}
                />
                <div className="dsh-scholar-board__drawer-subcard-head">
                  <span className="dsh-scholar-board__drawer-hint">{fig.plot?.commit ? `commit ${fig.plot.commit}` : ''}</span>
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ figures: figures.filter((f) => f.id !== fig.id) })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('投稿轮次', 'Submission rounds')}</h4>
              <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled} onClick={addRound}>
                {t('添加投稿', 'Add round')}
              </button>
            </div>
            {submissions.map((round, index) => (
              <div key={round.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-subcard-head">
                  <strong>{zh ? `第 ${index + 1} 轮` : `Round ${index + 1}`}</strong>
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({
                      submissions: submissions.filter((r) => r.id !== round.id),
                      revisions: revisions.filter((rev) => rev.roundId !== round.id),
                    })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('刊会', 'Venue')}
                    value={round.venue}
                    disabled={disabled}
                    onChange={(value) => patch({ submissions: submissions.map((r) => (r.id === round.id ? { ...r, venue: value } : r)) })}
                  />
                  <SelectField
                    label={t('结果', 'Decision')}
                    value={round.decision}
                    options={DECISIONS}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ submissions: submissions.map((r) => (r.id === round.id ? { ...r, decision: value as SubmissionDecision } : r)) })}
                  />
                </div>
                <div className="dsh-scholar-board__drawer-row-2">
                  <DateField
                    label={t('投稿日期', 'Submitted')}
                    due={round.submittedAt}
                    disabled={disabled}
                    onChange={(submittedAt) => patch({ submissions: submissions.map((r) => (r.id === round.id ? { ...r, submittedAt } : r)) })}
                  />
                  <DateField
                    label={t('修回期限', 'Revision deadline')}
                    due={round.deadline}
                    disabled={disabled}
                    onChange={(deadline) => patch({ submissions: submissions.map((r) => (r.id === round.id ? { ...r, deadline } : r)) })}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('审稿修回事项', 'Revision items')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled || submissions.length === 0}
                onClick={addRevision}
              >
                {t('添加修回', 'Add revision')}
              </button>
            </div>
            {revisions.map((rev) => (
              <div key={rev.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('审稿人 / 编号', 'Reviewer / #')}
                    value={rev.reviewer ?? ''}
                    disabled={disabled}
                    placeholder="R1-C2"
                    onChange={(value) => patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, reviewer: value } : r)) })}
                  />
                  <SelectField
                    label={t('状态', 'Status')}
                    value={rev.status}
                    options={REVISION_STATUSES}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, status: value as RevisionItem['status'] } : r)) })}
                  />
                </div>
                <TextAreaField
                  label={t('审稿意见', 'Feedback')}
                  value={rev.feedback}
                  disabled={disabled}
                  rows={2}
                  onChange={(value) => patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, feedback: value } : r)) })}
                />
                <TextAreaField
                  label={t('改动与回复', 'Change & reply')}
                  value={rev.change ?? ''}
                  disabled={disabled}
                  rows={2}
                  onChange={(value) => patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, change: value } : r)) })}
                />
                {rev.status === 'declined' ? (
                  <TextField
                    label={t('不采纳理由（必填）', 'Decline reason (required)')}
                    value={rev.reason ?? ''}
                    disabled={disabled}
                    onChange={(value) => patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, reason: value } : r)) })}
                  />
                ) : null}
                <div className="dsh-scholar-board__drawer-subcard-head">
                  {onCreateAction && recordId && !rev.actionId && rev.feedback.trim() !== '' ? (
                    <button
                      type="button"
                      className="dsh-scholar-board__drawer-btn"
                      disabled={disabled}
                      onClick={() => {
                        void onCreateAction(rev.feedback.trim().slice(0, 120), rev.id).then((actionId) => {
                          if (actionId) patch({ revisions: revisions.map((r) => (r.id === rev.id ? { ...r, actionId } : r)) })
                        })
                      }}
                    >
                      {t('转为行动项', 'Create action')}
                    </button>
                  ) : (
                    <span className="dsh-scholar-board__drawer-hint">{rev.actionId ? t('已关联行动项', 'Action linked') : ''}</span>
                  )}
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ revisions: revisions.filter((r) => r.id !== rev.id) })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <MaterialsEditor
            materials={materials}
            onChange={(next) => patch({ materials: next })}
            disabled={disabled}
            zh={zh}
            title={t('正文与代码材料', 'Manuscript & code materials')}
          />
        </div>
      </EditorPages>
    </div>
  )
}

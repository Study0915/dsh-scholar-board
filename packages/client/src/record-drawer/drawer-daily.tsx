import { EditorPages } from './editor-pages'
import { ProjectRequirements } from './project-requirements'
/**
 * 组会、行动项、毕业论文、横向项目、课程、事务与成员目录抽屉表单（D36）。
 */
import { meetingFeedback } from '@dsh-scholar-board/contracts'
import type { ReactNode } from 'react'
import type {
  CourseTerm,
  CourseWork,
  MaterialRef,
  ProjectDeliverable,
  ProjectMilestone,
  ProjectTask,
  ThesisExperiment,
  ThesisChapter,
  ThesisMilestone,
} from '@dsh-scholar-board/contracts'
import { DateField, MaterialsEditor, PillSelector, SelectField, TextAreaField, TextField } from './drawer-fields'
import type { EditorSectionProps } from './types'
import { ACTION_STATUSES, CHORE_STATUSES, uid } from './types'

const CHAPTER_STATUS = [
  { value: 'planned', zh: '规划', en: 'Planned' },
  { value: 'drafting', zh: '撰写中', en: 'Drafting' },
  { value: 'revising', zh: '修改中', en: 'Revising' },
  { value: 'done', zh: '已完成', en: 'Done' },
] as const

const ITEM_STATUS = [
  { value: 'todo', zh: '待办', en: 'To do' },
  { value: 'doing', zh: '进行中', en: 'Doing' },
  { value: 'done', zh: '已完成', en: 'Done' },
] as const

const PROJECT_TASK_STATUS = [
  { value: 'todo', zh: '待办', en: 'To do' },
  { value: 'doing', zh: '进行中', en: 'Doing' },
  { value: 'blocked', zh: '受阻', en: 'Blocked' },
  { value: 'done', zh: '已完成', en: 'Done' },
] as const

const DELIVERABLE_STATUS = [
  { value: 'draft', zh: '草稿', en: 'Draft' },
  { value: 'review', zh: '评审中', en: 'Review' },
  { value: 'delivered', zh: '已交付', en: 'Delivered' },
  { value: 'accepted', zh: '已验收', en: 'Accepted' },
] as const

export function MeetingEditor({ draft, patch, zh, disabled, recordId, onCreateAction }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []
  const feedbackText = String(draft.feedback ?? '').trim()

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('组会主题', 'Meeting title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <DateField label={t('组会日期', 'Date')} due={draft.date} disabled={disabled} onChange={(date) => patch({ date })} />
      <TextAreaField
        label={t('汇报要点', 'Topics to report')}
        value={String(draft.topics ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ topics: value })}
      />
      <TextAreaField
        label={t('导师与讨论反馈', 'Feedback')}
        value={String(draft.feedback ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ feedback: value })}
      />
      {onCreateAction && recordId && feedbackText !== '' ? (
        <details>
          <summary>{t('逐条转为行动项', 'Create actions from feedback')}</summary>
          {meetingFeedback(feedbackText, draft.feedbackKeys as string[] | undefined).map(row => (
            <button type="button" className="dsh-scholar-board__drawer-btn" key={row.id} disabled={disabled}
              onClick={() => void onCreateAction(row.text.slice(0, 180), row.id)}>+ {row.text}</button>
          ))}
        </details>
      ) : <small>{t('每行一条，保存后可勾选转为行动项。', 'One per line. Save to create actions.')}</small>}
      <TextAreaField
        label={t('未决问题', 'Open questions')}
        value={String(draft.openQuestions ?? '')}
        disabled={disabled}
        rows={2}
        onChange={(value) => patch({ openQuestions: value })}
      />
      <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
    </div>
  )
}

export function ActionEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []
  const status = String(draft.status ?? 'todo')

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('行动项标题', 'Action title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <PillSelector
        label={t('状态', 'Status')}
        value={status}
        options={ACTION_STATUSES}
        disabled={disabled}
        zh={zh}
        onChange={(value) => patch({ status: value })}
      />
      <DateField label={t('期限', 'Due date')} due={draft.due} disabled={disabled} onChange={(due) => patch({ due })} />
      {status === 'blocked' ? (
        <TextAreaField
          label={t('阻碍说明', 'Blocker note')}
          value={String(draft.blockedNote ?? '')}
          disabled={disabled}
          rows={2}
          onChange={(value) => patch({ blockedNote: value })}
        />
      ) : null}
      {status === 'done' ? (
        <TextAreaField
          label={t('完成说明', 'Completion note')}
          value={String(draft.doneNote ?? '')}
          disabled={disabled}
          rows={2}
          onChange={(value) => patch({ doneNote: value })}
        />
      ) : null}
      <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
    </div>
  )
}

export function ThesisEditor({ tab, onTabChange, draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const experiments = Array.isArray(draft.experiments) ? draft.experiments as ThesisExperiment[] : []
  const chapters = Array.isArray(draft.chapters) ? (draft.chapters as ThesisChapter[]) : []
  const milestones = Array.isArray(draft.milestones) ? (draft.milestones as ThesisMilestone[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('学位论文题目', 'Thesis title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <EditorPages initial={tab} onSelect={onTabChange}
        labels={[['chapters', t('章节进度', 'Chapters')], ['experiments', t('待补实验', 'Experiments')], ['milestones', t('学位节点', 'Milestones')], ['materials', t('材料', 'Files')]]}>
        <div className="dsh-scholar-board__drawer-form">
          <TextAreaField
            label={t('核心研究问题', 'Core question')}
            value={String(draft.question ?? '')}
            disabled={disabled}
            rows={2}
            onChange={(value) => patch({ question: value })}
          />

          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('章节进度', 'Chapters')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ chapters: [...chapters, { id: uid('ch'), title: '', status: 'planned' }] })}
              >
                {t('新增章节', 'Add chapter')}
              </button>
            </div>
            {chapters.map((chapter) => (
              <div key={chapter.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('章节名', 'Chapter')}
                    value={chapter.title}
                    disabled={disabled}
                    onChange={(value) => patch({ chapters: chapters.map((c) => (c.id === chapter.id ? { ...c, title: value } : c)) })}
                  />
                  <SelectField
                    label={t('状态', 'Status')}
                    value={chapter.status}
                    options={CHAPTER_STATUS}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ chapters: chapters.map((c) => (c.id === chapter.id ? { ...c, status: value as ThesisChapter['status'] } : c)) })}
                  />
                </div>
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-btn"
                  disabled={disabled}
                  onClick={() => patch({ chapters: chapters.filter((c) => c.id !== chapter.id) })}
                >
                  {t('移除章节', 'Remove')}
                </button>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <button className="dsh-scholar-board__drawer-btn" type="button" disabled={disabled}
            onClick={() => patch({ experiments: [...experiments, { id: uid('exp'), title: '', status: 'todo' }] })}>
            {t('新增待补实验', 'Add experiment')}
          </button>
          {experiments.map(item => {
            const change = (update: Partial<ThesisExperiment>): void =>
              patch({ experiments: experiments.map(row => row.id === item.id ? { ...row, ...update } : row) })
            return (
              <div key={item.id} className="dsh-scholar-board__drawer-subcard">
                <TextField label={t('实验名称', 'Experiment')} value={item.title} disabled={disabled}
                  onChange={title => change({ title })} />
                <SelectField label={t('状态', 'Status')} value={item.status} options={ITEM_STATUS} zh={zh} disabled={disabled}
                  onChange={status => change({ status: status as ThesisExperiment['status'] })} />
                <TextField label={t('方案', 'Plan')} value={item.plan ?? ''} disabled={disabled}
                  onChange={plan => change({ plan })} />
                <TextField label={t('备注', 'Notes')} value={item.note ?? ''} disabled={disabled}
                  onChange={note => change({ note })} />
                <button type="button" className="dsh-scholar-board__drawer-btn" disabled={disabled}
                  onClick={() => patch({ experiments: experiments.filter(row => row.id !== item.id) })}>{t('移除', 'Remove')}</button>
              </div>
            )
          })}
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('学位节点', 'Milestones')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ milestones: [...milestones, { id: uid('ms'), label: '', status: 'todo' }] })}
              >
                {t('新增节点', 'Add milestone')}
              </button>
            </div>
            {milestones.map((ms) => (
              <div key={ms.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('节点名称', 'Milestone')}
                    value={ms.label}
                    disabled={disabled}
                    placeholder={t('如 开题 / 盲审 / 答辩', 'e.g. Proposal / Defense')}
                    onChange={(value) => patch({ milestones: milestones.map((m) => (m.id === ms.id ? { ...m, label: value } : m)) })}
                  />
                  <DateField
                    label={t('日期', 'Due')}
                    due={ms.due}
                    disabled={disabled}
                    onChange={(due) => patch({ milestones: milestones.map((m) => (m.id === ms.id ? { ...m, due } : m)) })}
                  />
                </div>
                <div className="dsh-scholar-board__drawer-subcard-head">
                  <SelectField
                    label={t('状态', 'Status')}
                    value={ms.status}
                    options={ITEM_STATUS}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ milestones: milestones.map((m) => (m.id === ms.id ? { ...m, status: value as ThesisMilestone['status'] } : m)) })}
                  />
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ milestones: milestones.filter((m) => m.id !== ms.id) })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
        </div>
      </EditorPages>
    </div>
  )
}

export function ProjectEditor({ tab, onTabChange, draft, patch, zh, disabled, savedRecord }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const tasks = Array.isArray(draft.tasks) ? (draft.tasks as ProjectTask[]) : []
  const deliverables = Array.isArray(draft.deliverables) ? (draft.deliverables as ProjectDeliverable[]) : []
  const milestones = Array.isArray(draft.milestones) ? (draft.milestones as ProjectMilestone[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('项目名称', 'Project title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <EditorPages initial={tab} onSelect={onTabChange}
        labels={[['overview', t('项目概览', 'Overview')], ['tasks', t('负责事项', 'Tasks')], ['delivery', t('交付与验收', 'Delivery')], ['materials', t('材料', 'Files')]]}>
        <div className="dsh-scholar-board__drawer-form">
          <TextAreaField
            label={t('需求摘要', 'Summary')}
            value={String(draft.summary ?? '')}
            disabled={disabled}
            rows={3}
            onChange={(value) => patch({ summary: value })}
          />
          <ProjectRequirements draft={draft} patch={patch} zh={zh} disabled={disabled} savedRecord={savedRecord} />
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('负责事项', 'Tasks')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ tasks: [...tasks, { id: uid('pt'), title: '', status: 'todo' }] })}
              >
                {t('新增事项', 'Add task')}
              </button>
            </div>
            {tasks.map((task) => (
              <div key={task.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('事项', 'Task')}
                    value={task.title}
                    disabled={disabled}
                    onChange={(value) => patch({ tasks: tasks.map((x) => (x.id === task.id ? { ...x, title: value } : x)) })}
                  />
                  <SelectField
                    label={t('状态', 'Status')}
                    value={task.status}
                    options={PROJECT_TASK_STATUS}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ tasks: tasks.map((x) => (x.id === task.id ? { ...x, status: value as ProjectTask['status'] } : x)) })}
                  />
                </div>
                <div className="dsh-scholar-board__drawer-subcard-head">
                  <DateField
                    label={t('期限', 'Due')}
                    due={task.due}
                    disabled={disabled}
                    onChange={(due) => patch({ tasks: tasks.map((x) => (x.id === task.id ? { ...x, due } : x)) })}
                  />
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ tasks: tasks.filter((x) => x.id !== task.id) })}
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
              <h4 className="dsh-scholar-board__drawer-section-title">{t('交付物', 'Deliverables')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ deliverables: [...deliverables, { id: uid('del'), name: '', version: 'v1.0', status: 'draft' }] })}
              >
                {t('新增交付物', 'Add deliverable')}
              </button>
            </div>
            {deliverables.map((item) => (
              <div key={item.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('名称', 'Name')}
                    value={item.name}
                    fieldAttr="deliverable-name"
                    disabled={disabled}
                    onChange={(value) => patch({ deliverables: deliverables.map((d) => (d.id === item.id ? { ...d, name: value } : d)) })}
                  />
                  <TextField
                    label={t('版本', 'Version')}
                    value={item.version}
                    disabled={disabled}
                    onChange={(value) => patch({ deliverables: deliverables.map((d) => (d.id === item.id ? { ...d, version: value } : d)) })}
                  />
                </div>
                <div className="dsh-scholar-board__drawer-subcard-head">
                  <SelectField
                    label={t('状态', 'Status')}
                    value={item.status}
                    options={DELIVERABLE_STATUS}
                    disabled={disabled}
                    zh={zh}
                    onChange={(value) => patch({ deliverables: deliverables.map((d) => (d.id === item.id ? { ...d, status: value as ProjectDeliverable['status'] } : d)) })}
                  />
                  <button
                    type="button"
                    className="dsh-scholar-board__drawer-btn"
                    disabled={disabled}
                    onClick={() => patch({ deliverables: deliverables.filter((d) => d.id !== item.id) })}
                  >
                    {t('移除', 'Remove')}
                  </button>
                </div>
              </div>
            ))}
          </section>

          <section className="dsh-scholar-board__drawer-section">
            <div className="dsh-scholar-board__drawer-subcard-head">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('验收节点', 'Milestones')}</h4>
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ milestones: [...milestones, { id: uid('pm'), label: '', status: 'todo' }] })}
              >
                {t('新增节点', 'Add milestone')}
              </button>
            </div>
            {milestones.map((ms) => (
              <div key={ms.id} className="dsh-scholar-board__drawer-subcard">
                <div className="dsh-scholar-board__drawer-row-2">
                  <TextField
                    label={t('节点', 'Milestone')}
                    value={ms.label}
                    disabled={disabled}
                    onChange={(value) => patch({ milestones: milestones.map((m) => (m.id === ms.id ? { ...m, label: value } : m)) })}
                  />
                  <DateField
                    label={t('日期', 'Due')}
                    due={ms.due}
                    disabled={disabled}
                    onChange={(due) => patch({ milestones: milestones.map((m) => (m.id === ms.id ? { ...m, due } : m)) })}
                  />
                </div>
                <button
                  type="button"
                  className="dsh-scholar-board__drawer-btn"
                  disabled={disabled}
                  onClick={() => patch({ milestones: milestones.filter((m) => m.id !== ms.id) })}
                >
                  {t('移除', 'Remove')}
                </button>
              </div>
            ))}
          </section>
        </div>
        <div className="dsh-scholar-board__drawer-form">
          <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
        </div>
      </EditorPages>
    </div>
  )
}

export function CourseEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const term = (draft.term && typeof draft.term === 'object' ? draft.term : { label: '' }) as CourseTerm
  const work = Array.isArray(draft.work) ? (draft.work as CourseWork[]) : []
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('课程名称', 'Course title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <div className="dsh-scholar-board__drawer-row-2">
        <TextField
          label={t('学期（必填）', 'Term (required)')}
          value={term.label ?? ''}
          disabled={disabled}
          placeholder={t('如 2026 秋', 'e.g. 2026 Fall')}
          onChange={(value) => patch({ term: { ...term, label: value } })}
        />
        <TextField
          label={t('课程编号', 'Course code')}
          value={String(draft.code ?? '')}
          disabled={disabled}
          onChange={(value) => patch({ code: value })}
        />
      </div>
      <div className="dsh-scholar-board__drawer-row-2">
        <TextField
          label={t('任课教师', 'Instructor')}
          value={String(draft.teacher ?? '')}
          disabled={disabled}
          onChange={(value) => patch({ teacher: value })}
        />
        <TextField
          label={t('上课时间地点', 'Schedule')}
          value={String(draft.schedule ?? '')}
          disabled={disabled}
          onChange={(value) => patch({ schedule: value })}
        />
      </div>
      <TextAreaField
        label={t('课程笔记', 'Notes')}
        value={String(draft.notes ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ notes: value })}
      />

      <section className="dsh-scholar-board__drawer-section">
        <div className="dsh-scholar-board__drawer-subcard-head">
          <h4 className="dsh-scholar-board__drawer-section-title">{t('作业与考试', 'Assignments & exams')}</h4>
          <button
            type="button"
            className="dsh-scholar-board__drawer-btn"
            disabled={disabled}
            onClick={() => patch({ work: [...work, { id: uid('cw'), kind: 'assignment', title: '', status: 'todo' }] })}
          >
            {t('新增', 'Add item')}
          </button>
        </div>
        {work.map((item) => (
          <div key={item.id} className="dsh-scholar-board__drawer-subcard">
            <div className="dsh-scholar-board__drawer-row-2">
              <TextField
                label={t('名称', 'Title')}
                value={item.title}
                disabled={disabled}
                onChange={(value) => patch({ work: work.map((w) => (w.id === item.id ? { ...w, title: value } : w)) })}
              />
              <DateField
                label={t('截止日期', 'Due')}
                due={item.due}
                disabled={disabled}
                onChange={(due) => patch({ work: work.map((w) => (w.id === item.id ? { ...w, due } : w)) })}
              />
            </div>
            <div className="dsh-scholar-board__drawer-subcard-head">
              <SelectField
                label={t('状态', 'Status')}
                value={item.status}
                options={ITEM_STATUS}
                disabled={disabled}
                zh={zh}
                onChange={(value) => patch({ work: work.map((w) => (w.id === item.id ? { ...w, status: value as CourseWork['status'] } : w)) })}
              />
              <button
                type="button"
                className="dsh-scholar-board__drawer-btn"
                disabled={disabled}
                onClick={() => patch({ work: work.filter((w) => w.id !== item.id) })}
              >
                {t('移除', 'Remove')}
              </button>
            </div>
          </div>
        ))}
      </section>

      <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
    </div>
  )
}

export function ChoreEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const materials = Array.isArray(draft.materials) ? (draft.materials as MaterialRef[]) : []

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('事务标题', 'Title')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <div className="dsh-scholar-board__drawer-row-2">
        <TextField
          label={t('类别', 'Category')}
          value={String(draft.category ?? '')}
          disabled={disabled}
          placeholder={t('如 报销 / 实验室 / 行政', 'e.g. Lab / Admin')}
          onChange={(value) => patch({ category: value })}
        />
        <DateField label={t('期限', 'Due')} due={draft.due} disabled={disabled} onChange={(due) => patch({ due })} />
      </div>
      <PillSelector
        label={t('状态', 'Status')}
        value={String(draft.status ?? 'todo')}
        options={CHORE_STATUSES}
        disabled={disabled}
        zh={zh}
        onChange={(value) => patch({ status: value })}
      />
      <TextAreaField
        label={t('说明', 'Note')}
        value={String(draft.note ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ note: value })}
      />
      <MaterialsEditor materials={materials} onChange={(next) => patch({ materials: next })} disabled={disabled} zh={zh} />
    </div>
  )
}

export function MemberEditor({ draft, patch, zh, disabled }: EditorSectionProps): ReactNode {
  const t = (cn: string, en: string): string => (zh ? cn : en)
  const enabled = draft.enabled !== false

  return (
    <div className="dsh-scholar-board__drawer-form">
      <TextField
        label={t('称呼（个人目录标签，不要求真实姓名）', 'Display name')}
        value={String(draft.title ?? '')}
        disabled={disabled}
        maxLength={200}
        fieldAttr="title-input"
        onChange={(value) => patch({ title: value })}
      />
      <TextField
        label={t('角色说明', 'Role')}
        value={String(draft.role ?? '')}
        disabled={disabled}
        placeholder={t('如 信号处理方向 / 算法协作', 'e.g. Signal processing / ML')}
        onChange={(value) => patch({ role: value })}
      />
      <label className="dsh-scholar-board__drawer-rel-choice">
        <input
          type="checkbox"
          checked={enabled}
          disabled={disabled}
          onChange={(event) => patch({ enabled: event.target.checked })}
        />
        <span>{t('当前活跃（停用后仍保留历史分工记录）', 'Active (historical links stay when inactive)')}</span>
      </label>
      <TextAreaField
        label={t('备注', 'Note')}
        value={String(draft.note ?? '')}
        disabled={disabled}
        rows={3}
        onChange={(value) => patch({ note: value })}
      />
    </div>
  )
}

/**
 * 记录抽屉共享类型、文案表、默认值工厂与写盘字段清洗（D36）。
 *
 * 共享领域记录共用同一套校验前清洗规则：系统字段不提交、空字符串和空数组按约定省去，
 * 保证编辑抽屉写回 `widget-board:records.write` 时与宿主 `validate.ts` 形状严格一致。
 */
import type { DomainRecord, Due, MaterialRef, ProjectRequirement, RecordKind, RecordRef, StandardRecord } from '@dsh-scholar-board/contracts'
import { dueDateString, todayLocalIso } from '@dsh-scholar-board/contracts'

export interface LocalizedPair {
  zh: string
  en: string
}

export const KIND_TITLES: Record<RecordKind, LocalizedPair> = {
  meeting: { zh: '组会记录', en: 'Meeting' },
  action: { zh: '行动项', en: 'Action item' },
  manuscript: { zh: '小论文', en: 'Manuscript' },
  literature: { zh: '文献阅读', en: 'Literature' },
  standard: { zh: '标准阅读', en: 'Standard' },
  research: { zh: '研究记录', en: 'Research note' },
  run: { zh: '实验运行', en: 'Experiment run' },
  topic: { zh: '研究课题', en: 'Research topic' },
  thesis: { zh: '毕业论文', en: 'Thesis' },
  project: { zh: '横向项目', en: 'Project' },
  course: { zh: '课程学习', en: 'Course' },
  chore: { zh: '个人事务', en: 'Errand' },
  member: { zh: '成员目录', en: 'Member' },
  template: { zh: '实验模板', en: 'Template' },
}

export const VIEW_FIELD_LABELS: Record<string, LocalizedPair> = {
  title: { zh: '标题', en: 'Title' },
  date: { zh: '日期', en: 'Date' },
  due: { zh: '期限', en: 'Due' },
  stage: { zh: '阶段', en: 'Stage' },
  status: { zh: '状态', en: 'Status' },
  method: { zh: '做法', en: 'Method' },
  category: { zh: '类别', en: 'Category' },
  authors: { zh: '作者', en: 'Authors' },
  venue: { zh: '刊会', en: 'Venue' },
  requirements: { zh: '项目需求', en: 'Requirements' },
  no: { zh: '需求编号', en: 'Requirement number' },
  year: { zh: '年份', en: 'Year' },
  doi: { zh: 'DOI', en: 'DOI' },
  arxivId: { zh: 'arXiv ID', en: 'arXiv ID' },
  arxivVersion: { zh: 'arXiv 版本', en: 'arXiv version' },
  format: { zh: '稿件类型', en: 'Paper type' },
  url: { zh: '来源地址', en: 'Source URL' },
  target: { zh: '目标刊会', en: 'Target venue' },
  question: { zh: '研究问题', en: 'Research question' },
  purpose: { zh: '实验目的', en: 'Purpose' },
  goal: { zh: '目标', en: 'Goal' },
  hypothesis: { zh: '假设', en: 'Hypothesis' },
  steps: { zh: '步骤', en: 'Steps' },
  judgment: { zh: '当前判断', en: 'Judgment' },
  nextStep: { zh: '下一步', en: 'Next step' },
  blockers: { zh: '阻碍', en: 'Blockers' },
  blockedNote: { zh: '阻碍说明', en: 'Blocker note' },
  doneNote: { zh: '完成说明', en: 'Completion note' },
  topics: { zh: '汇报要点', en: 'Topics' },
  feedback: { zh: '反馈', en: 'Feedback' },
  openQuestions: { zh: '未决问题', en: 'Open questions' },
  understanding: { zh: '个人理解', en: 'Understanding' },
  questions: { zh: '问题', en: 'Questions' },
  environment: { zh: '环境', en: 'Environment' },
  seed: { zh: '随机种子', en: 'Seed' },
  evaluation: { zh: '评估集合', en: 'Evaluation' },
  conclusion: { zh: '结论', en: 'Conclusion' },
  conclusionBasis: { zh: '结论依据', en: 'Basis' },
  conclusionScope: { zh: '适用范围', en: 'Scope' },
  failure: { zh: '失败原因', en: 'Failure' },
  summary: { zh: '摘要', en: 'Summary' },
  notes: { zh: '笔记', en: 'Notes' },
  note: { zh: '备注', en: 'Note' },
  role: { zh: '角色', en: 'Role' },
  teacher: { zh: '教师', en: 'Instructor' },
  schedule: { zh: '课次', en: 'Schedule' },
  code: { zh: '编号 / 代码', en: 'Code' },
  term: { zh: '学期', en: 'Term' },
  parameters: { zh: '参数', en: 'Parameters' },
  config: { zh: '配置', en: 'Config' },
  metrics: { zh: '指标', en: 'Metrics' },
  datasets: { zh: '数据集', en: 'Datasets' },
  figures: { zh: '图表目录', en: 'Figures' },
  submissions: { zh: '投稿轮次', en: 'Submissions' },
  revisions: { zh: '修回意见', en: 'Revisions' },
  reading: { zh: '阅读记录', en: 'Reading log' },
  chapters: { zh: '章节', en: 'Chapters' },
  experiments: { zh: '待补实验', en: 'Experiments' },
  milestones: { zh: '节点', en: 'Milestones' },
  tasks: { zh: '事项', en: 'Tasks' },
  deliverables: { zh: '交付物', en: 'Deliverables' },
  issues: { zh: '问题', en: 'Issues' },
  work: { zh: '作业与考试', en: 'Coursework' },
  label: { zh: '名称', en: 'Label' },
  name: { zh: '名称', en: 'Name' },
  value: { zh: '数值', en: 'Value' },
  unit: { zh: '单位', en: 'Unit' },
  version: { zh: '版本', en: 'Version' },
  decision: { zh: '决定', en: 'Decision' },
  change: { zh: '改动', en: 'Change' },
  text: { zh: '内容', en: 'Text' },
}

export const ACTION_STATUSES = [
  { value: 'todo', zh: '待办', en: 'To do' },
  { value: 'doing', zh: '进行中', en: 'Doing' },
  { value: 'blocked', zh: '受阻', en: 'Blocked' },
  { value: 'done', zh: '已完成', en: 'Done' },
  { value: 'cancelled', zh: '已取消', en: 'Cancelled' },
] as const

export const MANUSCRIPT_STAGES = [
  { value: 'idea', zh: '构思', en: 'Idea' },
  { value: 'experiment', zh: '实验', en: 'Experiment' },
  { value: 'writing', zh: '写作', en: 'Writing' },
  { value: 'internal-review', zh: '内审', en: 'Review' },
  { value: 'submitted', zh: '已投稿', en: 'Submitted' },
  { value: 'revision', zh: '修回', en: 'Revision' },
  { value: 'accepted', zh: '已接收', en: 'Accepted' },
  { value: 'archived', zh: '归档', en: 'Archived' },
] as const

export const LITERATURE_STAGES = [
  { value: 'queued', zh: '待读', en: 'To read' },
  { value: 'reading', zh: '在读', en: 'Reading' },
  { value: 'understood', zh: '已理解', en: 'Understood' },
] as const

export const RUN_STATUSES = [
  { value: 'planned', zh: '计划', en: 'Planned' },
  { value: 'running', zh: '运行中', en: 'Running' },
  { value: 'succeeded', zh: '成功', en: 'Succeeded' },
  { value: 'failed', zh: '失败', en: 'Failed' },
  { value: 'cancelled', zh: '已取消', en: 'Cancelled' },
] as const

export const RESEARCH_METHODS = [
  { value: 'derivation', zh: '理论推导', en: 'Derivation' },
  { value: 'simulation', zh: '数值仿真', en: 'Simulation' },
  { value: 'experiment', zh: '实测实验', en: 'Experiment' },
] as const

export const CHORE_STATUSES = [
  { value: 'todo', zh: '待办', en: 'To do' },
  { value: 'doing', zh: '进行中', en: 'Doing' },
  { value: 'done', zh: '已完成', en: 'Done' },
  { value: 'cancelled', zh: '已取消', en: 'Cancelled' },
] as const

export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function todayIsoDate(): string {
  return todayLocalIso()
}

export function dueToInput(due: unknown): string {
  return dueDateString(due)
}

export function inputToDue(value: string): Due | undefined {
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return undefined
  return { kind: 'date', date: trimmed, timeZone: localTimeZone() }
}

export function formatDueDisplay(due: unknown): string {
  if (due === null || typeof due !== 'object') return ''
  const item = due as Partial<Due>
  if (item.kind === 'instant' && typeof item.at === 'string') return item.at.slice(0, 16).replace('T', ' ')
  return dueDateString(due)
}

export function uid(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${rand}`
}

export function standardEdition({ organization, number, release, version }: StandardRecord): string {
  const rel = release && /^\d+$/.test(release) ? 'Rel. ' + release : release
  return [organization + ' ' + number, rel, /^\d/.test(version) ? 'v' + version : version].filter(Boolean).join(' · ')
}

/** 同名规范可能对应多个版本，关联前就要能分清。 */
export function recordCaption(record: DomainRecord): string {
  return record.kind === 'standard' ? standardEdition(record) + ' · ' + record.title : record.title
}

export function newStandardVersion(record: StandardRecord): Record<string, unknown> {
  const { title, organization, number, release, id } = record
  return { title, organization, number, release, previousId: id }
}

export function requirementCaption(item: ProjectRequirement): string {
  return [item.no, item.title, item.version].filter(Boolean).join(' · ')
}

/** 各种记录类型的新建默认表单对象。 */
export function defaultDraftFor(kind: RecordKind, prefill?: Record<string, unknown>): Record<string, unknown> {
  const base: Record<string, unknown> = { kind, title: '' }
  switch (kind) {
    case 'meeting':
      base.date = inputToDue(todayIsoDate())
      break
    case 'action':
      base.status = 'todo'
      break
    case 'manuscript':
      base.stage = 'idea'
      break
    case 'literature':
      base.stage = 'queued'
      break
    case 'research':
      base.method = 'experiment'
      break
    case 'run':
      base.status = 'planned'
      break
    case 'course':
      base.term = { label: '' }
      break
    case 'chore':
      base.category = '日常'
      base.status = 'todo'
      break
    case 'member':
      base.enabled = true
      break
    default:
      break
  }
  return prefill ? { ...base, ...prefill, kind } : base
}

const SYSTEM_KEYS = new Set([
  'id', 'schemaVersion', 'revision', 'createdAt', 'updatedAt',
  'archived', 'deletedAt', 'lastEditedBy', 'stageHistory', 'feedbackKeys',
])

/** 清理表单对象供 `records.write` 提交：去掉系统只读字段和空值。 */
export function buildWritePayload(
  draft: Record<string, unknown>,
  mode: 'create' | 'update',
  original?: DomainRecord | null,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const keys = new Set([
    ...Object.keys(draft),
    ...(mode === 'update' && original ? Object.keys(original) : []),
  ])
  for (const key of keys) {
    if (SYSTEM_KEYS.has(key)) continue
    if (mode === 'update' && key === 'kind') continue
    const value = draft[key]
    if (value === undefined || value === null) {
      if (mode === 'update' && original && (original as unknown as Record<string, unknown>)[key] !== undefined) {
        out[key] = null
      }
      continue
    }
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed === '' && key !== 'title' && key !== 'category') {
        if (mode === 'update' && original && (original as unknown as Record<string, unknown>)[key] !== undefined) {
          out[key] = null
        }
        continue
      }
      out[key] = trimmed
      continue
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        if (mode === 'update' && original && Array.isArray((original as unknown as Record<string, unknown>)[key])) {
          out[key] = []
        }
        continue
      }
      out[key] = value
      continue
    }
    out[key] = value
  }
  if (mode === 'create') out.kind = draft.kind
  return out
}

export interface EditorSectionProps {
  draft: Record<string, unknown>
  patch: (changes: Record<string, unknown>) => void
  zh: boolean
  disabled: boolean
  caller: string
  recordId?: string
  savedRecord?: DomainRecord
  tab?: string
  onTabChange: (id: string) => void
  onNewVersion?: () => void
  onCreateAction?: (title: string, sourceEntry?: string) => Promise<string | undefined>
  onOpenRecord?: (ref: RecordRef, mode?: 'view' | 'edit') => void
  onLookupDoi?: (doi: string) => Promise<void>
  doiStatus?: string
}

export function cleanMaterials(list: MaterialRef[]): MaterialRef[] {
  return list.filter((item) => item.title.trim() !== '' && (item.kind === 'local' ? (item.path ?? '').trim() !== '' : (item.url ?? '').trim() !== ''))
}

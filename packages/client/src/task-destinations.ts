import { RECORD_KINDS, TASK_GROUPS } from '@dsh-scholar-board/contracts'
import type { DomainRecord, RecordKind } from '@dsh-scholar-board/contracts'
import { KIND_TITLES, recordCaption } from './record-drawer/types'

type Destination = {
  title: string
  task: string
  hint: string
} & (
  | { type: 'navigate', widget: string, section?: string }
  | { type: 'pick', kind: RecordKind, tab: string }
  | { type: 'open', kind: RecordKind, id?: string, tab?: string }
)
export type { Destination }

const categories: Record<RecordKind, string> = {
  action: 'today', meeting: 'meetings', literature: 'reading', research: 'lab', run: 'lab',
  template: 'lab', manuscript: 'writing', thesis: 'writing', topic: 'projects', project: 'projects',
  member: 'projects', course: 'today', chore: 'today', standard: 'reading',
}
const frequent: RecordKind[] = ['action', 'meeting', 'literature', 'research', 'manuscript', 'topic']

const sections = [
  ['research-overview', 'all', '今日待办', 'Open actions', '今日行动 任务 todo'],
  ['research-overview', 'overdue', '已逾期', 'Overdue', '超期 过期'],
  ['research-overview', 'today', '今天到期', 'Due today', '今日截止 今日到期 deadline'],
  ['research-overview', 'blocked', '受阻行动', 'Blocked actions', '受阻原因 阻碍 卡住'],
  ['research-overview', 'unscheduled', '未排期', 'Unscheduled', '无截止日期'],
  ['meeting-records', 'record', '组会记录', 'Meeting notes', '组会反馈 反馈转行动 组会纪要 feedback'],
  ['meeting-records', 'review', '进度回顾', 'Progress review', '组会回顾 完成说明 未决问题 复盘 汇报 questions'],
  ['meeting-records', 'outline', '下次提纲', 'Next agenda', '下次组会 准备组会 组会提纲 提纲预览 outline'],
] as const

const pages: Array<[RecordKind, string, string, string, string]> = [
  ['literature', 'basic', '书目信息', 'Bibliography', '作者 DOI'],
  ['literature', 'notes', '阅读笔记', 'Reading notes', '文献笔记 阅读记录'],
  ['literature', 'citation', '引用与材料', 'Citation & files', 'BibTeX 引文'],
  ['standard', 'basic', '规范版本', 'Standard version', '标准版本 人工核查 Release'],
  ['standard', 'sections', '条款笔记', 'Clause notes', '标准条款 章节定位 设计依据'],
  ['standard', 'changes', '变更请求', 'Change requests', 'CR 标准变更'],
  ['manuscript', 'progress', '写作进度', 'Writing progress', '论文进度'],
  ['manuscript', 'figures', '图表', 'Figures', '图表目录'],
  ['manuscript', 'submission', '投稿与修回', 'Submission & reviews', '审稿意见 投稿轮次 修回意见 rebuttal'],
  ['thesis', 'chapters', '章节进度', 'Chapters', '论文目录'],
  ['thesis', 'experiments', '待补实验', 'Missing experiments', '补实验'],
  ['thesis', 'milestones', '学位节点', 'Milestones', '答辩 开题'],
  ['project', 'tasks', '负责事项', 'Project tasks', '项目任务 分工'],
  ['project', 'delivery', '交付与验收', 'Delivery', '交付物 项目验收'],
]

export function recordDestination(record: DomainRecord, zh: boolean, tab?: string): Destination {
  return { type: 'open', kind: record.kind, id: record.id, tab, title: recordCaption(record),
    task: categories[record.kind], hint: KIND_TITLES[record.kind][zh ? 'zh' : 'en'] }
}

/** 同时匹配中英文和用户常用称呼。只为当前看板上实际存在的组件提供跳转。 */
export function destinations(query: string, available: Set<string>, zh: boolean, picker?: Extract<Destination, { type: 'pick' }>): Destination[] {
  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '')
  const term = normalize(query)
  const results: Destination[] = []
  function include(item: Destination, keywords: string) {
    if (normalize(item.title + ' ' + keywords).includes(term)) results.push(item)
  }
  if (term && !picker) {
    for (const task of TASK_GROUPS) {
      const hint = zh ? task.zh : task.en
      task.widgets.forEach((widget, i) => {
        if (!available.has(widget)) return
        const parts = sections.filter(row => row[0] === widget)
        if (parts.length) {
          for (const [, section, cn, en, aliases] of parts) {
            include({ type: 'navigate', task: task.id, widget, section, title: zh ? cn : en, hint },
              [cn, en, aliases, task.zh, task.en].join(' '))
          }
        } else {
          const cn = task.labels[i]!
          const en = task.english[i]!
          const aliases: Record<string, string> = {
            'paper-feed': '文献追踪 arxiv 订阅', 'literature-records': '文献阅读',
            'standard-records': '标准阅读 技术资料 技术规范 Standards',
            'run-comparison': '实验比较 实验对比 对照', 'research-records': '实验方案 实验设计',
            'run-records': '实验运行', 'research-heatmap': '热力图 heatmap', 'action-items': '全部待办',
          }
          include({ type: 'navigate', task: task.id, widget, title: zh ? cn : en, hint },
            [cn, en, task.zh, task.en, aliases[widget]].join(' '))
        }
      })
    }
    for (const [kind, tab, cn, en, aliases] of pages) {
      const label = KIND_TITLES[kind]
      include({ type: 'pick', task: categories[kind], kind, tab, title: zh ? cn : en,
        hint: label[zh ? 'zh' : 'en'] }, [cn, en, aliases, label.zh + cn].join(' '))
    }
  }
  for (const kind of picker ? [picker.kind] : term ? RECORD_KINDS : frequent) {
    if (kind === 'template') continue
    const { zh: cn, en } = KIND_TITLES[kind]
    include({ type: 'open', kind, task: categories[kind], tab: picker?.tab,
      title: zh ? '新建' + cn : 'New ' + en.toLowerCase(), hint: picker?.title ?? '＋' },
      '新建' + cn + ' new ' + en + (kind === 'research' ? ' 新建实验方案' : kind === 'action' ? ' 新建待办' : ''))
  }
  return results
}

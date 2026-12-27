/** 任务页和组件库使用同一份次序及中英文标签。 */
export const TASK_GROUPS = [
  { id: 'today', zh: '今日行动', en: 'Today', widgets: ['research-overview', 'action-items', 'research-heatmap'], labels: ['今天', '全部行动', '科研活跃'], english: ['Today', 'All actions', 'Activity'] },
  { id: 'meetings', zh: '组会与回顾', en: 'Meetings', widgets: ['meeting-records'], labels: ['组会'], english: ['Meetings'] },
  { id: 'reading', zh: '文献管理', en: 'Literature', widgets: ['literature-records', 'paper-feed'], labels: ['阅读', '追踪'], english: ['Read', 'Discover'] },
  { id: 'lab', zh: '实验研究', en: 'Experiments', widgets: ['research-records', 'run-records', 'run-comparison'], labels: ['方案', '运行', '比较'], english: ['Plans', 'Runs', 'Compare'] },
  { id: 'writing', zh: '论文写作', en: 'Writing', widgets: ['manuscript-records', 'thesis-records'], labels: ['小论文', '毕业论文'], english: ['Papers', 'Thesis'] },
  { id: 'projects', zh: '课题与项目', en: 'Projects', widgets: ['topic-records', 'project-records', 'member-records'], labels: ['研究课题', '横向项目', '成员'], english: ['Topics', 'Contracts', 'Members'] },
]

export function taskFor(widget: string) {
  return TASK_GROUPS.find(task => task.widgets[0] === widget)
}

/** 任务页和组件库使用同一份次序及中英文标签。 */
export const TASK_GROUPS = [
  { id: 'today', zh: '今日行动', en: 'Today', widgets: ['research-overview', 'action-items', 'research-heatmap'], labels: ['今天', '全部行动', '科研活跃'], english: ['Today', 'All actions', 'Activity'] },
  { id: 'meetings', zh: '组会与回顾', en: 'Meetings', widgets: ['meeting-records'], labels: ['组会'], english: ['Meetings'] },
  { id: 'reading', zh: '文献管理', en: 'Literature', widgets: ['literature-records', 'paper-feed', 'standard-records'], labels: ['阅读', '追踪', '标准'], english: ['Read', 'Discover', 'Standards'] },
  { id: 'lab', zh: '实验研究', en: 'Experiments', widgets: ['research-records', 'run-records', 'run-comparison'], labels: ['方案', '运行', '比较'], english: ['Plans', 'Runs', 'Compare'] },
  { id: 'writing', zh: '论文写作', en: 'Writing', widgets: ['manuscript-records', 'thesis-records'], labels: ['小论文', '毕业论文'], english: ['Papers', 'Thesis'] },
  { id: 'projects', zh: '课题与项目', en: 'Projects', widgets: ['topic-records', 'project-records', 'member-records'], labels: ['研究课题', '横向项目', '成员'], english: ['Topics', 'Contracts', 'Members'] },
]

/** 工具组合按需放入看板。组件次序与看板包中的标签顺序一致，不能随显示名称变化。 */
export const TOOL_GROUPS = [
  { id: 'focus', category: 'utility', zh: '专注计时', en: 'Focus', widgets: ['pomodoro', 'todo', 'clock'], labels: ['番茄钟', '临时清单', '翻页时钟'], english: ['Pomodoro', 'Quick list', 'Flip clock'] },
  { id: 'dates', category: 'utility', zh: '日历计划', en: 'Calendar', widgets: ['calendar', 'countdown', 'year-progress'], labels: ['月历', '倒计时', '年度进度'], english: ['Month', 'Countdown', 'Year'] },
  { id: 'daily', category: 'utility', zh: '生活助手', en: 'Daily tools', widgets: ['light-switch', 'weather', 'fortune'], labels: ['开关灯', '天气', '今日运势'], english: ['Theme', 'Weather', 'Fortune'] },
  { id: 'campus', category: 'campus', zh: '校园与个人', en: 'Personal', widgets: ['campus', 'course-records', 'chore-records'], labels: ['校园事务', '课程', '个人事务'], english: ['Campus', 'Course', 'Errands'] },
  { id: 'usage', category: 'data', zh: '用量与余额', en: 'Usage', widgets: ['session-usage', 'heatmap', 'dsh-balance'], labels: ['Token 用量', '活动热图', '余额'], english: ['Tokens', 'Activity', 'Balance'] },
  { id: 'sessions', category: 'data', zh: '会话概览', en: 'Sessions', widgets: ['list', 'stat', 'chart'], labels: ['会话列表', '数字', '趋势图'], english: ['List', 'Totals', 'Chart'] },
  { id: 'capacity', category: 'data', zh: '运行与容量', en: 'System', widgets: ['system-metrics', 'gauge', 'progress'], labels: ['运行成本', '表盘', '进度条'], english: ['Cost', 'Gauges', 'Progress'] },
  { id: 'development', category: 'data', zh: '代码仓库', en: 'Repository', widgets: ['timeline', 'diff', 'github-issues'], labels: ['时间线', '改动', 'Issues'], english: ['Timeline', 'Diff', 'Issues'] },
  { id: 'inspect', category: 'data', zh: '数据查看', en: 'Inspector', widgets: ['table', 'kv', 'json'], labels: ['表格', '键值', 'JSON'], english: ['Table', 'Key-value', 'JSON'] },
  { id: 'content', category: 'display', zh: '内容展示', en: 'Content', widgets: ['links', 'markdown', 'image', 'board-hero'], labels: ['链接', '文档', '图片', '题头'], english: ['Links', 'Docs', 'Image', 'Hero'] },
  { id: 'effects', category: 'display', zh: '动效卡片', en: 'Effects', widgets: ['flip-card', 'holographic-card', 'magnetic-card'], labels: ['翻转卡', '全息卡', '磁吸卡'], english: ['Flip', 'Hologram', 'Magnetic'] },
]

export type ToolGroup = typeof TOOL_GROUPS[number]
export const CARD_GROUPS = [...TASK_GROUPS, ...TOOL_GROUPS]

export function taskFor(widget: string) {
  return CARD_GROUPS.find(task => task.widgets[0] === widget)
}

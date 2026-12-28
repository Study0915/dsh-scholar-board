import type { Board, ToolGroup, WidgetSummary } from '@dsh-scholar-board/contracts'
import { TOOL_GROUPS } from '@dsh-scholar-board/contracts'

const aliases: Record<string, string> = {
  todo: '待办 速记 任务 checklist', pomodoro: '专注 番茄计时 timer', calendar: '日历 日期',
  countdown: '日期倒计时 截止日 deadline', 'light-switch': '主题 深色 浅色 夜间模式 dark mode',
  'chore-records': '其他事务 杂事 报销', heatmap: '热力图 Token 活动',
  'github-issues': 'GitHub issue 今日宜休', timeline: 'Git 提交历史 log', diff: 'Git 代码差异',
  'session-usage': 'Token 消耗 会话用量', 'dsh-balance': 'DSH 账户 钱包', 'year-progress': '年进度',
  markdown: 'Markdown 笔记 代码', links: '网址 导航 书签', 'system-metrics': 'CPU 内存 性能',
}

export function toolFor(widget: string) {
  return TOOL_GROUPS.find(task => task.widgets.includes(widget))
}

export function toolMatches(group: ToolGroup, index: number, query: string, summary?: WidgetSummary) {
  const widget = group.widgets[index]!
  const text = [widget, group.zh, group.en, group.labels[index], group.english[index],
    aliases[widget], summary?.title.zh, summary?.title.en].join(' ')
  return text.toLowerCase().replace(/\s+/g, '').includes(query.toLowerCase().replace(/\s+/g, ''))
}

export function toolState(board: Board, task: ToolGroup) {
  const items = board.instances.filter(item => task.widgets.includes(item.widget))
  const singles = items.filter(item => !item.group)
  const duplicate = new Set(singles.map(item => item.widget)).size !== singles.length
  const linked = items.some(item => item.group?.template === 'tabs' && item.widget === task.widgets[0])
  return { linked, duplicate, count: singles.length }
}

export function toolDestinations(search: string, board: Board, widgets: Readonly<Record<string, WidgetSummary>>, zh: boolean) {
  return TOOL_GROUPS.flatMap(group => {
    if (!group.widgets.every(id => widgets[id]?.source === 'builtin')) return []
    const { count, linked, duplicate } = toolState(board, group)
    const combine = !linked && count > 0 && !duplicate
    const action = linked ? (zh ? '打开' : 'Open') : combine ? (zh ? '合并 ' + count + ' 张' : 'Combine ' + count) :
      (zh ? '加入' : 'Add')
    const hint = action + ' · ' + (zh ? group.zh : group.en)
    return group.widgets.flatMap((widget, i) => {
      if (!toolMatches(group, i, search, widgets[widget])) return []
      return [{ type: 'tool' as const, task: group.id, title: (zh ? group.labels : group.english)[i]!,
        widget, group, combine, hint }]
    })
  })
}

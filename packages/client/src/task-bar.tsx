import type { Board, WidgetSummary } from '@dsh-scholar-board/contracts'
import { TASK_GROUPS, TOOL_GROUPS } from '@dsh-scholar-board/contracts'
import { useContext, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { TaskFinder } from './task-finder'
import { TaskNavigation, ToolNavigation } from './task-navigation'
import { isChinese } from './copy'
import { TaskIcon, taskStyle } from './task-card'

interface Navigation {
  boards: Board[]
  widgets: Readonly<Record<string, WidgetSummary>>
  active: Board
  busy: boolean
  onSelect: (id: string) => void
  onTools: () => void
  onCreate: () => void
}

export function TaskBar({ boards, widgets, active, busy, onSelect, onTools, onCreate }: Navigation): ReactNode {
  const nav = useRef<HTMLElement>(null)
  const targets = useContext(TaskNavigation)
  const tools = useContext(ToolNavigation)
  const target = tools?.target
  useEffect(() => {
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [target, active.instances.length])
  const members = active.instances.filter(item => item.group?.template === 'tabs')
  const caller = members.find(item => ['read', 'open', 'write'].every(name =>
    widgets[item.widget]?.capabilities?.includes('widget-board:records.' + name)))
  function locate(task: string, widget?: string, section?: string) {
    const root = nav.current?.closest('.dsh-scholar-board')
    const card = root?.querySelector<HTMLElement>('[data-task-id="' + task + '"]')
    if (!card || !root || !nav.current) return
    const member = members.find(item => item.widget === widget)
    if (member) targets?.get(member.id)?.(section)
    tools?.select(task)
    card.focus({ preventScroll: true })
    root.scrollTop += card.getBoundingClientRect().top - nav.current.getBoundingClientRect().bottom - 12
  }
  const zh = isChinese()
  const labels = zh ? ['今天', '组会', '文献', '实验', '写作', '项目'] : ['Today', 'Meetings', 'Read', 'Lab', 'Write', 'Projects']
  return (
    <nav ref={nav} className="dsh-scholar-board__taskbar" aria-label={active.title}>
      <strong>{zh ? active.title : 'Research'}</strong>
      <div>
        {TASK_GROUPS.map((task, index) => active.instances.some(item => item.group?.template === 'tabs' && item.widget === task.widgets[0]) &&
          <button type="button" key={task.id} style={taskStyle(task.id)} aria-current={target === task.id ? 'location' : undefined}
            onClick={() => locate(task.id)}><TaskIcon id={task.id} />{labels[index]}</button>)}
        {TOOL_GROUPS.filter(task => members.some(item => item.widget === task.widgets[0])).map(task =>
          <button type="button" key={task.id} style={taskStyle(task.id)} aria-current={target === task.id ? 'location' : undefined}
            onClick={() => locate(task.id)}><TaskIcon id={task.id} />{zh ? task.zh : task.en}</button>)}
      </div>
      <TaskFinder key={active.id} instance={caller} widget={caller ? widgets[caller.widget] : undefined}
        available={new Set(members.map(item => item.widget))} locate={locate} />
      {tools?.error && <span role="alert">{tools.error}</span>}
      <button type="button" onClick={onTools}>{zh ? '工具箱' : 'Tools'}</button>
      <select data-original-layout="" value="" disabled={busy} aria-label={zh ? '原布局' : 'Layouts'}
        onChange={event => event.target.value === 'new' ? onCreate() : onSelect(event.target.value)}>
        <option value="" disabled>{zh ? '原布局' : 'Layouts'}</option>
        {boards.filter(item => item.id !== active.id).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        <option value="new">{zh ? '+ 新建看板' : '+ New board'}</option>
      </select>
    </nav>
  )
}

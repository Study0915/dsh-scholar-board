import { useContext } from 'react'
import type { ReactNode } from 'react'
import { TOOL_GROUPS } from '@dsh-scholar-board/contracts'
import { isChinese } from './copy'
import { TaskIcon, taskStyle } from './task-card'
import { ToolNavigation } from './task-navigation'
import { toolMatches, toolState } from './tool-catalog'

export function ToolShelf({ category, keyword, hasResearch }: { category: string, keyword: string, hasResearch: boolean }): ReactNode {
  const tools = useContext(ToolNavigation)
  const zh = isChinese()
  if (!tools) return null
  const { board, widgets, busy, open } = tools
  const groups = TOOL_GROUPS.filter(group => (category === 'all' || category === group.category) &&
    group.widgets.every(id => widgets[id]?.source === 'builtin') &&
    group.widgets.some((id, i) => toolMatches(group, i, keyword, widgets[id])))
  if (!groups.length) return !hasResearch && keyword ?
    <p className="dsh-scholar-board__library-section-hint">{zh ? '没有匹配的工具组合，也可以切到「单卡」查找。' :
      'No matching tool groups. Try the Cards tab.'}</p> : null
  return (
    <section className="dsh-scholar-board__shelf" aria-label={zh ? '工具组合' : 'Tool groups'}>
      <p>{zh ? '点选下方标签加入整组或打开已有组合。合并会保留已有单卡内容，并补齐缺少的工具。' :
        'Select a tab to add or open its group. Combine keeps existing cards on this board and adds missing tools.'}</p>
      {tools.error && <p role="alert">{tools.error}</p>}
      <div>
        {groups.map(task => {
          const { linked, count, duplicate } = toolState(board, task)
          const combine = !linked && count > 0 && !duplicate
          const label = linked ? (zh ? '打开' : 'Open') : combine ? (zh ? '合并 ' + count + ' 张' : 'Combine ' + count) :
            (zh ? '＋ 加入' : '+ Add')
          const name = zh ? task.zh : task.en
          return (
            <article key={task.id} style={taskStyle(task.id)} data-tool-group={task.id} data-joined={linked}>
              <header>
                <TaskIcon id={task.id} />
                <strong>{name}</strong>
                {linked && <button type="button" disabled={busy} data-split-tool={task.id}
                  aria-label={(zh ? '拆分为单卡 · ' : 'Split into cards · ') + name}
                  onClick={() => open(task, undefined, 'split')}>{zh ? '拆分' : 'Split'}</button>}
                <button type="button" disabled={busy} data-add-task={task.id} aria-label={label + ' · ' + name}
                  onClick={() => open(task, undefined, combine ? 'combine' : undefined)}>{label}</button>
              </header>
              <div>
                {task.widgets.map((widget, i) =>
                  <button key={widget} type="button" disabled={busy} data-tool-widget={widget}
                    data-match={!!keyword && toolMatches(task, i, keyword, widgets[widget])}
                    aria-label={label + ' · ' + (zh ? task.labels[i] : task.english[i])}
                    onClick={() => open(task, widget, combine ? 'combine' : undefined)}>
                    {zh ? task.labels[i] : task.english[i]}
                  </button>)}
              </div>
              {!linked && duplicate && <small>{zh ? '有同类单卡，将另建组合。' : 'Duplicate cards stay separate.'}</small>}
            </article>
          )
        })}
      </div>
    </section>
  )
}

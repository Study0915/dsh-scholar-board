import { memo, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { TOOL_GROUPS } from '@dsh-scholar-board/contracts'
import { TaskIcon } from './task-card'
import { ToolNavigation } from './task-navigation'
import { toolState } from './tool-catalog'

/** 静态载波插图，不代表测量数据。用曲线而非逐帧绘制，缩放看板时无需重算。 */
const Signal = memo(function Signal(): ReactNode {
  return (
    <svg className="dsh-scholar-board__signal" viewBox="0 0 600 100" preserveAspectRatio="none"
      fill="none" stroke="currentColor" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => {
        const t = i / 27
        const y = 48 * t
        const d = `M0 55 C90 55 92 ${60 - y} 154 ${48 - y / 2}
          S236 ${124 - y * 1.8} 296 ${50 - y / 2}
          S370 ${8 + 2 * y} 426 ${46 + y / 2}
          S500 48 600 48`
        return <path key={i} d={d} strokeWidth={i === 0 ? 1.6 : .85} opacity={i === 0 ? .86 : .16 + t * .34} />
      })}
    </svg>
  )
})

function LocalDay({ zh }: { zh: boolean }): ReactNode {
  const [date, setDate] = useState(() => new Date())
  useEffect(() => {
    const midnight = new Date(date)
    midnight.setHours(24, 0, 0, 0)
    const timer = window.setTimeout(() => setDate(new Date()), Math.max(1, midnight.getTime() - Date.now()))
    return () => window.clearTimeout(timer)
  }, [date])
  return <time>{date.toLocaleDateString(zh ? 'zh-CN' : 'en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })}</time>
}

export function WorkbenchHeader({ title, zh }: { title: string, zh: boolean }): ReactNode {
  const tools = useContext(ToolNavigation)
  return (
    <header className="dsh-scholar-board__mast" data-dsh-scholar-board-mast="">
      <div>
        <h1 title={title}>{title}</h1>
        <LocalDay zh={zh} />
      </div>
      <Signal />
      {tools && <aside aria-label={zh ? '快捷工具' : 'Quick tools'}>
        {TOOL_GROUPS.filter(group => group.id === 'focus' || group.id === 'dates').map(group => {
          if (!group.widgets.every(id => tools.widgets[id]?.source === 'builtin')) return null
          const { linked, count, duplicate } = toolState(tools.board, group)
          const combine = !linked && count > 0 && !duplicate
          const action = linked ? (zh ? '打开' : 'Open') : combine ? (zh ? '合并' : 'Combine') : (zh ? '加入' : 'Add')
          const name = zh ? group.zh : group.en
          return <button key={group.id} type="button" data-quick-tool={group.id}
            aria-label={action + ' · ' + name} disabled={tools.busy}
            title={[action, ...(zh ? group.labels : group.english)].join(' · ')}
            onClick={() => tools.open(group, undefined, combine ? 'combine' : undefined)}>
            <TaskIcon id={group.id} /><span className="dsh-scholar-board__quick-name">{name}</span>
            <span aria-hidden="true">{linked ? '↗' : combine ? action : '+'}</span>
          </button>
        })}
      </aside>}
    </header>
  )
}

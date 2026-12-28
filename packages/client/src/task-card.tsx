import { useCallback, useContext, useEffect, useLayoutEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { BoardInstance, WidgetSummary } from '@dsh-scholar-board/contracts'
import { taskFor } from '@dsh-scholar-board/contracts'
import tokens from '@dsh-scholar-board/contracts/tokens.json'
import { TaskNavigation, ToolNavigation } from './task-navigation'
import { CardShell } from './card-shell'
import { CardSurface } from './card-surface'
import { isChinese, t } from './copy'
import type { FlipGroupCardProps } from './flip-group'

type TaskProps = Omit<FlipGroupCardProps, 'front' | 'back' | 'frontWidget' | 'backWidget' | 'onSettings'> & {
  members: BoardInstance[]
  widgets: Readonly<Record<string, WidgetSummary>>
  onConfigure: (id: string, button: HTMLButtonElement) => void
}

const paths: Record<string, string> = {
  today: 'M9 6h12M9 12h12M9 18h12M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4',
  meetings: 'M3 4h18v13H10l-6 4v-4H3ZM7 9h10M7 13h6',
  reading: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  lab: 'M8 3h8m-6 0v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3M8 14h8',
  writing: 'M4 16l13-13 4 4L8 20l-5 1ZM14 6l4 4M13 21h8',
  projects: 'M2 5h8l2 3h10v12H2ZM2 11h20',
  focus: 'M12 6a8 8 0 1 1-.1 0M10 2h4M12 2v4M12 14l3-4M18 7l2-2',
  dates: 'M3 5h18v16H3ZM7 3v4M17 3v4M3 10h18M7 14h2m4 0h2m-8 4h2',
  daily: 'M12 7a5 5 0 1 1-.1 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  campus: 'M2 9l10-5 10 5-10 5ZM6 12v5q6 4 12 0v-5M22 9v7',
  usage: 'M3 7h18v13H3ZM3 7l14-4v4M21 12h-6v4h6',
  sessions: 'M3 4h18v14H9l-6 4ZM7 9h10m-10 4h6',
  capacity: 'M4 19a10 10 0 1 1 16 0ZM12 15l5-7M5 14h2M12 6v2',
  development: 'M7 3a2 2 0 1 1-.1 0M7 7v10M7 17a2 2 0 1 1-.1 0M17 3a2 2 0 1 1-.1 0M17 7q0 9-10 9',
  inspect: 'M3 4h18v16H3ZM3 9h18M9 9v11M3 15h18',
  content: 'M4 3h16v18H4ZM8 8h8m-8 4h8m-8 4h4',
  effects: 'M10 3l2 7 7 2-7 2-2 7-2-7-6-2 6-2ZM19 2v5m-2-3h5',
}

export function taskStyle(id: string): CSSProperties {
  return { '--task': tokens.taskColors[id as keyof typeof tokens.taskColors] } as CSSProperties
}

export function TaskIcon({ id }: { id: string }): ReactNode {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]} /></svg>
}

/** 固定任务组保留访问过的页面，在后台停止推送，切换时不销毁本地选择。 */
export function TaskCard({
  members, widgets, placement, onConfigure, onRemoveGroup, controls, frames, onState, onNotify, theme, ...shell
}: TaskProps): ReactNode {
  const front = members[0]!
  const task = taskFor(front.widget)
  const preferred = useContext(ToolNavigation)?.preferred
  const [current, select] = useState(() => Math.max(0, members.findIndex(i => i.widget === preferred)))
  const [visited, setVisited] = useState([current])
  const [paused, setPaused] = useState(false)
  const targets = useContext(TaskNavigation)
  const [request, setRequest] = useState<{ id: string, name: string }>()
  const activate = useCallback((index: number, id: string, section?: string) => {
    setVisited(ids => ids.includes(index) ? ids : [...ids, index])
    select(index)
    setRequest(section ? { id, name: section } : undefined)
  }, [])
  useLayoutEffect(() => {
    if (!targets) return
    members.forEach((member, i) => targets.set(member.id, section => activate(i, member.id, section)))
    return () => { members.forEach(member => targets.delete(member.id)) }
  }, [targets, members, activate])
  const active = members[current] ?? front
  const zh = isChinese()
  const title = (zh ? task?.zh : task?.en) ?? front.widget
  const labels = zh ? task?.labels : task?.english
  useEffect(() => controls.register(front.id, {
    pause: () => setPaused(true), resume: () => setPaused(false),
  }), [controls, front.id])
  return (
    <CardShell {...shell} id={front.id} placement={placement} onRemove={onRemoveGroup}
      {...(widgets[active.widget]?.settings || active.source !== undefined
        ? { onSettings: (button: HTMLButtonElement) => onConfigure(active.id, button) } : {})}>
      <section className="dsh-scholar-board__task" style={taskStyle(task?.id ?? 'today')}
        data-task-id={task?.id} data-active-member={active.id} tabIndex={-1} aria-label={title}>
        <header>
          <strong><TaskIcon id={task?.id ?? 'today'} />{title}</strong>
          {members.length > 1 && <div role="tablist" aria-label={title}>
            {members.map((member, index) => (
              <button key={member.id} type="button" role="tab" aria-selected={active === member}
                aria-controls={'panel-' + member.id} tabIndex={active === member ? 0 : -1}
                title={zh ? widgets[member.widget]?.title.zh : widgets[member.widget]?.title.en}
                onClick={() => activate(index, member.id)}
                onKeyDown={event => {
                  const buttons = event.currentTarget.parentElement?.querySelectorAll('button')
                  const count = members.length
                  const next = ({ ArrowRight: (index + 1) % count, ArrowLeft: (index + count - 1) % count,
                    Home: 0, End: count - 1 } as Record<string, number>)[event.key]
                  if (next === undefined) return
                  event.preventDefault()
                  buttons?.[next]?.focus()
                }}>{labels?.[index] ?? member.widget}</button>
            ))}
          </div>}
        </header>
        {members.map((instance, index) => {
          const widget = widgets[instance.widget]
          const hidden = instance !== active
          return (
            <div key={instance.id} id={'panel-' + instance.id} hidden={hidden}
              role={members.length > 1 ? 'tabpanel' : 'group'} aria-label={labels?.[index] ?? title}
              ref={node => { node?.toggleAttribute('inert', hidden) }}>
              {visited.includes(index) && (widget
                ? <CardSurface sectionRequest={request?.id === instance.id ? request : undefined}
                    key={widget.hash} instance={instance} widget={widget} frames={frames}
                    placement={{ ...placement, id: instance.id, x: 0, y: 0, height: Math.max(1, placement.height - 64) }}
                    theme={theme} onState={onState} onNotify={onNotify} paused={paused || hidden} />
                : <p>{t('unavailable')}</p>)}
            </div>
          )
        })}
      </section>
    </CardShell>
  )
}

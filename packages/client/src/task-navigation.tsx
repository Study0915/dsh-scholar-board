import { createContext, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import type { Board, ToolGroup, WidgetSummary, WorkspaceSnapshot } from '@dsh-scholar-board/contracts'
import { addGroup } from './snapshot'

type Activate = (section?: string) => void

/** 注册表仅属于当前工作台，同一页面的其他看板不响应定位。 */
export const TaskNavigation = createContext<Map<string, Activate> | null>(null)

interface Props {
  children: ReactNode
  board: Board | null
  widgets?: Readonly<Record<string, WidgetSummary>>
  shell: RefObject<HTMLDivElement | null>
  apply: (snapshot: WorkspaceSnapshot) => void
  closeLibrary: () => void
  busy: boolean
}

interface Tools {
  board: Board
  widgets: Readonly<Record<string, WidgetSummary>>
  preferred?: string
  busy: boolean
  error: string
  target: string
  select: (id: string) => void
  open: (group: Pick<ToolGroup, 'widgets' | 'id'>, widget?: string, action?: 'combine' | 'split') => void
}
export const ToolNavigation = createContext<Tools | null>(null)

export function TaskNavigationProvider({ children, board, widgets, shell, apply, closeLibrary, busy }: Props): ReactNode {
  const targets = useRef(new Map<string, Activate>())
  const [preferred, prefer] = useState<string>()
  const [target, select] = useState('today')
  const [error, setError] = useState('')
  const [intent, setIntent] = useState<{ id: string, widget: string, boardId: string }>()
  const active = useRef(board?.id)
  active.current = board?.id
  const pending = useRef(false)

  useEffect(() => {
    select('today')
    setError('')
  }, [board?.id])

  // 写入响应与订阅快照可能先后抵达，等目标组实际挂载后再切换和滚动。
  useEffect(() => {
    if (!intent || !board || !shell.current) return
    const root = shell.current
    const front = board.instances.find(i => i.group?.id === intent.id && i.group.side === 'front')
    const item = board.instances.find(i => i.group?.id === intent.id && i.widget === intent.widget)
    setIntent(undefined)
    if (!front || !item || intent.boardId !== board.id) return
    targets.current.get(item.id)?.()
    const card = Array.from(root.querySelectorAll<HTMLElement>('[data-instance]'))
      .find(node => node.dataset.instance === front.id)?.querySelector<HTMLElement>('[data-task-id]')
    if (!card) return
    card.focus({ preventScroll: true })
    const top = root.querySelector('.dsh-scholar-board__taskbar')?.getBoundingClientRect().bottom ??
      root.getBoundingClientRect().top
    root.scrollTop += card.getBoundingClientRect().top - top - 12
  }, [board, intent, shell])

  const open: Tools['open'] = (task, widget = task.widgets[0]!, action) => {
    if (!board || busy || pending.current) return
    const boardId = board.id
    const existing = board.instances.find(i => i.group?.template === 'tabs' && i.widget === task.widgets[0])?.group
    setError('')
    if (action !== 'split') select(task.id)
    if (existing && !action) {
      closeLibrary()
      setIntent({ id: existing.id, widget, boardId })
      return
    }
    pending.current = true
    prefer(widget)
    const expectedLayoutRevision = board.layoutRevision
    const operation = action === 'split' ? { action, expectedLayoutRevision, group: existing?.id ?? '' }
      : action === 'combine' ? { action, expectedLayoutRevision } : undefined
    void addGroup(boardId, undefined, task.id, operation).then(({ id, snapshot }) => {
      if (active.current !== boardId) return
      apply(snapshot)
      if (action !== 'split') {
        closeLibrary()
        setIntent({ id, widget, boardId })
      }
    }, (reason: Error) => {
      if (active.current === boardId) setError(reason.message)
    }).finally(() => {
      pending.current = false
      prefer(undefined)
    })
  }

  return <TaskNavigation.Provider value={targets.current}>
    <ToolNavigation.Provider value={board && widgets ?
      { board, widgets, preferred: preferred ?? intent?.widget, busy: busy || !!preferred, error, open, target, select } : null}>
      {children}
    </ToolNavigation.Provider>
  </TaskNavigation.Provider>
}

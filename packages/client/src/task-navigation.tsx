import { createContext, useRef } from 'react'
import type { ReactNode } from 'react'

type Activate = (section?: string) => void

/** 注册表仅属于当前工作台，同一页面的其他看板不响应定位。 */
export const TaskNavigation = createContext<Map<string, Activate> | null>(null)

export function TaskNavigationProvider({ children }: { children: ReactNode }): ReactNode {
  const targets = useRef(new Map<string, Activate>())
  return <TaskNavigation.Provider value={targets.current}>{children}</TaskNavigation.Provider>
}

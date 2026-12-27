import type { Board } from '@dsh-scholar-board/contracts'

type Controls = Map<string, { resume(): void, pause(): void }>

/** 普通卡和翻面组沿用可见性协议，任务组只给当前页订阅数据。 */
export function observeCards(root: HTMLElement, board: Board | null, controls: Controls, report: (ids: string[]) => void): () => void {
  const visible = new Set<HTMLElement>()
  const twins = new Map<string, string>()
  for (const member of board?.instances ?? []) {
    if (member.group?.template === 'flip' && member.group.side === 'back') twins.set(member.group.id, member.id)
  }
  const pairs = new Map<string, string>()
  for (const member of board?.instances ?? []) {
    const back = member.group && twins.get(member.group.id)
    if (back && member.group?.side === 'front') pairs.set(member.id, back)
  }
  const update = (): void => {
    const ids: string[] = []
    for (const cell of visible) {
      const id = cell.querySelector<HTMLElement>('[data-active-member]')?.dataset.activeMember ?? cell.dataset.instance
      if (!id) continue
      ids.push(id)
      const back = pairs.get(id)
      if (back) ids.push(back)
    }
    report(ids)
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const cell = entry.target as HTMLElement
      const handlers = controls.get(cell.dataset.instance ?? '')
      if (entry.isIntersecting) {
        visible.add(cell)
        handlers?.resume()
      } else {
        visible.delete(cell)
        handlers?.pause()
      }
    }
    update()
  })
  const tabs = new MutationObserver(update)
  tabs.observe(root, { attributes: true, subtree: true, attributeFilter: ['data-active-member'] })
  const cells = root.querySelectorAll<HTMLElement>('[data-instance]')
  for (const cell of cells) observer.observe(cell)
  if (!cells.length) report([])
  return () => { observer.disconnect(); tabs.disconnect() }
}

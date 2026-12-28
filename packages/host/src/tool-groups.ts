import type { Board, BoardInstance, GroupAddRequest, ToolGroup } from '@dsh-scholar-board/contracts'
import { TOOL_GROUPS } from '@dsh-scholar-board/contracts'
import { nextCardLayout } from '@dsh-scholar-board/model'
import { taskInstances } from './default-boards'
import { isRecord } from './guards'
import type { WidgetRecord } from './library'
import { Refusal } from './refusal'

/** 合并与拆分只替换原排列单元。独立卡的实例身份、配置、凭据和本地状态都跟随原实例。 */
function replaceUnits(board: Board, old: BoardInstance[], replacements: BoardInstance[]): Board {
  const removed = new Set(old.map(item => item.id))
  const remaining = board.instances.filter(item => !removed.has(item.id))
  const start = board.instances.findIndex(item => removed.has(item.id))
  remaining.splice(start, 0, ...replacements)
  const next = { ...board, instances: remaining }
  const aligned = board.arrangement?.aligned
  if (!aligned || !board.arrangement) return next
  const boxes = { ...aligned.boxes }
  const order = aligned.order.filter(id => !removed.has(id))
  const index = aligned.order.findIndex(id => removed.has(id))
  for (const id of removed) delete boxes[id]
  const units = replacements.filter(item => item.group?.side !== 'back')
  order.splice(index < 0 ? order.length : index, 0, ...units.map(item => item.id))
  for (const item of units) boxes[item.id] = { w: item.layout.w, h: item.layout.h }
  return { ...next, arrangement: { ...board.arrangement, aligned: { order, boxes } } }
}

function combine(board: Board, task: ToolGroup, records: Map<string, WidgetRecord>) {
  const singles = board.instances.filter(item => !item.group && task.widgets.includes(item.widget))
  if (!singles.length || new Set(singles.map(item => item.widget)).size !== singles.length ||
    board.instances.some(item => item.group?.template === 'tabs' && task.widgets.includes(item.widget))) {
    throw new Refusal(409, '单卡缺失、同类型卡片重复或组合已存在，请刷新看板')
  }
  if (task.widgets.some(widget => records.get(widget)?.source !== 'builtin')) throw new Refusal(400, '组合所需组件不完整')
  const first = singles[0]!
  const layout = { ...first.layout, h: Math.max(26, first.layout.h) }
  const members = taskInstances(records, task, layout).map(fresh => {
    const before = singles.find(item => item.widget === fresh.widget)
    return before ? { ...before, layout, group: fresh.group } : fresh
  })
  return { board: replaceUnits(board, singles, members), id: members[0]!.group!.id }
}

function split(board: Board, task: ToolGroup, id: string) {
  const group = board.instances.filter(item => item.group?.id === id)
  if (group.length !== task.widgets.length || group.some((item, i) =>
    item.group?.template !== 'tabs' || item.widget !== task.widgets[i] || item.group.side !== (i ? 'back' : 'front'))) {
    throw new Refusal(400, '只可拆分指定的完整工具组合')
  }
  const others = board.instances.filter(item => item.group?.id !== id)
  const singles: BoardInstance[] = []
  for (const { group: _group, ...item } of group) {
    const layout = singles.length ? nextCardLayout([...others, ...singles], item.layout) : item.layout
    singles.push({ ...item, layout })
  }
  return { board: replaceUnits(board, group, singles), id: singles[0]!.id }
}

export function organizeTools(board: Board, request: GroupAddRequest, records: Map<string, WidgetRecord>) {
  const op = request.organize
  const task = TOOL_GROUPS.find(tool => tool.id === request.task)
  if (!task || !isRecord(op) || !Number.isSafeInteger(op.expectedLayoutRevision) || request.layout !== undefined) {
    throw new Refusal(400, '需指定工具组合及当前布局修订号')
  }
  if (op.expectedLayoutRevision !== board.layoutRevision) throw new Refusal(409, '布局已更改，请刷新后重试')
  if (op.action === 'combine') return combine(board, task, records)
  if (op.action === 'split' && typeof op.group === 'string' && op.group) return split(board, task, op.group)
  throw new Refusal(400, '不支持的工具组合操作')
}

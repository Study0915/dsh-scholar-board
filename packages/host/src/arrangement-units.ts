import type { Arrangement, AlignedBox, Board } from '@dsh-scholar-board/contracts'
import { CARD_HEIGHT_TIERS_REM, DEFAULT_HEIGHT_REM, MAX_COLUMNS, snapCardHeight } from '@dsh-scholar-board/model'
import { isRecord } from './guards'

/** 排列单元 id 的合法形状：非空字符串。 */
function isUnitId(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

/**
 * 一份排列偏好合不合法：模式认得，整齐模式带一份形状正确的顺序与盒子表（D33）。
 *
 * 顺序里不重复、不留空项，盒子表与顺序的键集合一致，每份盒子是 1—4 列的整数与合法高度档。
 *
 * @param value - 外来值。
 * @returns 可以当 `Arrangement` 用时为真。
 */
export function isArrangement(value: unknown): value is Arrangement {
  if (!isRecord(value)) return false
  if (value.mode !== 'free' && value.mode !== 'aligned') return false
  if (value.mode === 'free' && value.aligned === undefined) return true
  const aligned = value.aligned
  if (!isRecord(aligned)) return false
  const { order, boxes } = aligned
  if (!Array.isArray(order) || !order.every(isUnitId)) return false
  if (new Set(order).size !== order.length) return false
  if (!isRecord(boxes)) return false
  const keys = Object.keys(boxes)
  if (keys.length !== order.length) return false
  for (const id of order) {
    const box = boxes[id]
    if (!isRecord(box)) return false
    const { w, h } = box
    if (!Number.isSafeInteger(w) || (w as number) < 1 || (w as number) > MAX_COLUMNS) return false
    if (typeof h !== 'number' || CARD_HEIGHT_TIERS_REM.includes(h as never) === false) return false
  }
  return true
}

/**
 * 一块看板上的排列单元：普通实例按自己的 id，翻面组按正面那张实例的 id（D33）。
 *
 * @param board - 看板。
 * @returns 排列单元 id，按实例顺序、每组只算一格。
 */
export function arrangementUnitsOf(board: Board): string[] {
  const seen = new Set<string>()
  const units: string[] = []
  for (const instance of board.instances) {
    if (instance.group === undefined) {
      units.push(instance.id)
      continue
    }
    if (seen.has(instance.group.id)) continue
    const groupId = instance.group.id
    seen.add(groupId)
    const front = board.instances.find((candidate) => candidate.group !== undefined && candidate.group.id === groupId && candidate.group.side === 'front')
    units.push((front ?? instance).id)
  }
  return units
}

/**
 * 把一块看板的排列偏好收进当前看板：清掉指向已不存在的单元的悬空引用（D33）。
 *
 * 形状本身不对的那一份不在这里修补——版本 3 的看板读到不合法的排列偏好属于损坏数据，由
 * `readBoard` 报错并保留原文件；这里只处理「形状对、但引用已经过时」的常态。
 *
 * @param board - 读出来的看板。
 * @returns 收好之后的看板，以及有没有改动。
 */
export function withArrangement(board: Board): { board: Board, changed: boolean } {
  const arrangement = board.arrangement
  if (arrangement === undefined) return { board, changed: false }
  const aligned = arrangement.aligned
  if (aligned === undefined) return { board, changed: false }
  const units = arrangementUnitsOf(board)
  const known = new Set(units)
  const byId = new Map(board.instances.map((instance) => [instance.id, instance]))
  const kept: string[] = []
  for (const id of aligned.order) if (known.has(id) && !kept.includes(id)) kept.push(id)
  for (const id of units) if (!kept.includes(id)) kept.push(id)
  let changed = kept.length !== aligned.order.length
  const boxes: Record<string, AlignedBox> = {}
  for (const id of kept) {
    const instance = byId.get(id)
    const box = isAlignedBox(aligned.boxes[id])
      ? aligned.boxes[id]
      : instance === undefined ? { w: 1, h: DEFAULT_HEIGHT_REM } : { w: instance.layout.w, h: snapCardHeight(instance.layout.h) }
    if (boxes[id] === undefined && !isAlignedBox(aligned.boxes[id])) changed = true
    boxes[id] = box
  }
  if (Object.keys(aligned.boxes).length !== kept.length) changed = true
  if (!changed) return { board, changed: false }
  return { board: { ...board, arrangement: { mode: arrangement.mode, aligned: { order: kept, boxes } } }, changed: true }
}

/** 一份盒子是不是合法的高度档与列数。 */
function isAlignedBox(value: unknown): value is AlignedBox {
  if (!isRecord(value)) return false
  const { w, h } = value
  return Number.isSafeInteger(w) && (w as number) >= 1 && (w as number) <= MAX_COLUMNS
    && typeof h === 'number' && CARD_HEIGHT_TIERS_REM.includes(h as never)
}

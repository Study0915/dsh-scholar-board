import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { CARD_GROUPS, TOOL_GROUPS, taskFor } from '@dsh-scholar-board/contracts'
import type { Board, ToolGroup } from '@dsh-scholar-board/contracts'
import { loadLibrary } from '../src/library'
import type { WidgetRecord } from '../src/library'
import { seedBoards, taskInstances } from '../src/default-boards'
import { organizeTools } from '../src/tool-groups'

let records: Map<string, WidgetRecord>
beforeAll(async () => {
  const dir = fileURLToPath(new URL('../../widgets/', import.meta.url))
  records = (await loadLibrary([{ dir, source: 'builtin' }])).records
})

function combine(board: Board, task: ToolGroup) {
  return organizeTools(board, { task: task.id,
    organize: { action: 'combine', expectedLayoutRevision: board.layoutRevision } }, records)
}

describe('科研和工具组合清单', () => {
  it('覆盖所有内置组件且没有重复，标签与组件顺序一一对应', () => {
    expect(CARD_GROUPS.flatMap(group => group.widgets).sort()).toEqual([...records.keys()].sort())
    expect(new Set(CARD_GROUPS.map(group => group.id)).size).toEqual(CARD_GROUPS.length)
    for (const group of CARD_GROUPS) {
      expect(group.labels).toHaveLength(group.widgets.length)
      expect(group.english).toHaveLength(group.widgets.length)
      expect(taskFor(group.widgets[0]!)).toBe(group)
    }
  })

  it.each(TOOL_GROUPS)('画廊合并与拆分 $zh 保留每个实例及排列单元', group => {
    const board = seedBoards(records)[3]
    const { board: merged, id } = combine(board, group)
    const members = merged.instances.filter(i => i.group?.id === id)
    expect(members.map(item => item.widget)).toEqual(group.widgets)
    expect(merged.instances).toHaveLength(board.instances.length)
    const expected = board.arrangement!.aligned!.order.length - members.length + 1
    expect(merged.arrangement!.aligned!.order).toHaveLength(expected)
    expect(merged.arrangement!.aligned!.order).toContain(members[0]!.id)
    const { board: split } = organizeTools(merged, { task: group.id,
      organize: { action: 'split', group: id, expectedLayoutRevision: merged.layoutRevision } }, records)
    expect(split.instances.map(i => i.id).sort()).toEqual(board.instances.map(i => i.id).sort())
    expect(Object.keys(split.arrangement!.aligned!.boxes).sort()).toEqual([...board.arrangement!.aligned!.order].sort())
    for (const { layout, ...original } of board.instances) {
      expect(split.instances.find(i => i.id === original.id)).toMatchObject(original)
    }
  })

  it('补齐缺少的工具，原来的日历翻面组保持不变', () => {
    const board = seedBoards(records)[2]
    const old = board.instances.filter(item => item.group?.template === 'flip')
    const dates = TOOL_GROUPS.find(g => g.id === 'dates')!
    const [timer] = taskInstances(records, dates, { x: 0, y: 0, w: 1, h: 26 }).filter(i => i.widget === 'countdown')
    const single = { ...timer!, group: undefined }
    const withTimer = { ...board, arrangement: { mode: 'free' as const }, instances: [...board.instances, single] }
    const merged = combine(withTimer, dates).board
    expect(merged.instances.filter(item => item.group?.template === 'flip')).toEqual(old)
    expect(merged.instances.find(item => item.id === single.id)?.group?.template).toBe('tabs')
    expect(merged.instances).toHaveLength(withTimer.instances.length + 2)
    expect(merged.arrangement).toEqual({ mode: 'free' })
  })

  it('拒绝重复单卡、失效修订号和借用其他组合的拆分请求', () => {
    const board = seedBoards(records)[2]
    const focus = TOOL_GROUPS.find(g => g.id === 'focus')!
    const another = seedBoards(records)[2].instances.find(i => i.widget === 'todo')!
    expect(() => combine({ ...board, instances: [...board.instances, another] }, focus)).toThrow(/重复/)
    const { board: merged, id } = combine(board, focus)
    expect(() => organizeTools(merged, { task: 'focus',
      organize: { action: 'split', group: id, expectedLayoutRevision: merged.layoutRevision + 1 } }, records)).toThrow(/布局已更改/)
    expect(() => organizeTools(merged, { task: 'dates',
      organize: { action: 'split', group: id, expectedLayoutRevision: merged.layoutRevision } }, records)).toThrow(/完整工具组合/)
  })
})

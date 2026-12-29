import { describe, expect, it } from 'vitest'
import { TASK_GROUPS } from '@dsh-scholar-board/contracts'
import { destinations } from '../src/task-destinations'

const available = new Set(TASK_GROUPS.flatMap(task => task.widgets))
describe('工作台查找', () => {
  it('空白时只列出六项速记，按需找其他记录类型', () => {
    expect(destinations('', available, true)).toHaveLength(6)
    const all = destinations('新建', available, true)
    expect(all).toHaveLength(13)
    expect(all).not.toContainEqual(expect.objectContaining({ kind: 'template' }))
  })

  it('别名可以定位到具体子页，不能跳向不存在的成员', () => {
    expect(destinations('实验 比较', available, false)[0]).toMatchObject({ widget: 'run-comparison', task: 'lab' })
    expect(destinations('实验比较', new Set(), true)).toHaveLength(0)
    expect(destinations('未决问题', available, true)[0]).toMatchObject({ section: 'review', task: 'meetings' })
    expect(destinations('BLOCKED', available, true)[0]).toMatchObject({ section: 'blocked', task: 'today' })
  })

  it('按标准别名定位文献组，条款和变更请求直达对应子页', () => {
    expect(destinations('标准阅读', available, true)[0]).toMatchObject({ task: 'reading', widget: 'standard-records' })
    expect(destinations('新建标准', available, true)[0]).toMatchObject({ type: 'open', kind: 'standard' })
    expect(destinations('设计依据', available, true)[0]).toMatchObject({ type: 'pick', kind: 'standard', tab: 'sections' })
    expect(destinations('change requests', available, false)[0]).toMatchObject({ type: 'pick', kind: 'standard', tab: 'changes' })
  })

  it('编辑子页只提供对应记录类型的新建入口', () => {
    const picker = destinations('BibTeX', available, true)[0]
    if (picker.type !== 'pick') throw new Error('缺少引用页入口')
    expect(destinations('', available, true, picker)).toMatchObject([
      { type: 'open', kind: 'literature', tab: 'citation' },
    ])
  })
})

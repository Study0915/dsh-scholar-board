'use strict'
const assert = require('node:assert/strict')
const { frameOf } = require('./frames.cjs')
const { workspace, activeBoard } = require('./board.cjs')

/** 在真实看板中把原版的计时器、清单和时钟合到一个位置，再拆分验证状态。 */
async function checkTools(page) {
  const tools = page.getByRole('button', { name: '工具箱', exact: true })
  const focus = page.locator('[data-task-id="focus"]')
  const shelf = page.locator('[data-dsh-scholar-board-library][data-open="true"]')
  const selectList = shelf.locator('[data-tool-widget="todo"]')
  const todoFrame = () => frameOf(page, '[data-task-id="focus"] [aria-label="临时清单"] iframe')
  const board = async () => activeBoard(await workspace(page))
  const initialCount = (await board()).instances.length
  await tools.click()
  await selectList.waitFor()
  assert.equal(await shelf.locator('[data-tool-group]').count(), 11)
  assert.equal(await shelf.locator('[data-tool-widget]').count(), 34)
  assert.equal(await shelf.locator('iframe').count(), 0)
  const search = shelf.getByRole('searchbox')
  await search.fill('番茄')
  assert.equal(await shelf.locator('[data-tool-group]').count(), 1)
  await search.fill('')
  await selectList.click()
  await focus.getByRole('tab', { name: '临时清单', selected: true }).waitFor()
  const todo = await todoFrame()
  const field = todo.locator('#todo-input')
  const text = '整理仪器预约材料'
  await field.fill(text)
  const todoId = (await board()).instances.find(i => i.widget === 'todo').id
  const saved = page.waitForResponse(res => res.url().endsWith('/instance/' + todoId + '/state') && res.ok())
  await field.press('Enter')
  await saved
  await todo.getByText(text, { exact: true }).waitFor()
  const joined = await board()
  const list = joined.instances.find(i => i.widget === 'todo')
  assert.equal(list.state.items[0].text, text)
  assert.equal(joined.instances.length, initialCount + 3)
  assert.equal(joined.arrangement.aligned.order.length, 7)
  await field.fill('保留输入')
  await focus.getByRole('tab', { name: '翻页时钟' }).click()
  await page.getByRole('button', { name: '查找功能或记录' }).click()
  const finder = page.getByRole('combobox', { name: '查找功能或记录' })
  await finder.fill('临时清单')
  await finder.press('Enter')
  await focus.getByRole('tab', { name: '临时清单', selected: true }).waitFor()
  assert.equal(await field.inputValue(), '保留输入')
  assert.equal((await board()).instances.length, joined.instances.length)

  await tools.click()
  await shelf.locator('[data-split-tool="focus"]').click()
  await shelf.locator('[data-tool-group="focus"][data-joined="false"]').waitFor()
  const singles = await board()
  assert.equal(singles.arrangement.aligned.order.length, 9)
  assert.equal(singles.instances.find(i => i.id === list.id).group, undefined)
  assert.deepEqual(singles.instances.find(i => i.id === list.id).state, list.state)
  const conflict = await page.request.post(new URL('api/widget-board/boards/' + singles.id + '/group', page.url()).toString(), {
    data: { task: 'focus', organize: { action: 'combine', expectedLayoutRevision: joined.layoutRevision } },
  })
  assert.equal(conflict.status(), 409)
  await selectList.click()
  await focus.getByRole('tab', { name: '临时清单', selected: true }).waitFor()
  await (await todoFrame()).getByText(text, { exact: true }).waitFor()
  const combined = await board()
  assert.deepEqual(combined.instances.map(i => i.id), joined.instances.map(i => i.id))
  assert.deepEqual(combined.arrangement.aligned.order, joined.arrangement.aligned.order)
  console.log('PASS  组合卡按需添加、查找复用、拆分、冲突保护及保留清单内容')

  await page.getByRole('button', { name: '查找功能或记录' }).click()
  await finder.fill('日期倒计时')
  await finder.press('Enter')
  await page.locator('[data-task-id="dates"]').getByRole('tab', { name: '倒计时', selected: true }).waitFor()
  const result = await board()
  assert.equal(result.instances.length, joined.instances.length + 3)
  assert.equal(result.arrangement.aligned.order.length, 8)
  console.log('PASS  从首页搜索添加原版工具并定位指定标签')
  return result
}
module.exports = { checkTools }

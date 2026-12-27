#!/usr/bin/env node
'use strict'
/**
 * 首次打开科研工作台并切换原布局：日常科研空启动可用，效率工具保留公开学术入口。
 */
const { frameOf } = require('./frames.cjs')
const { openBoard } = require('./panel.cjs')
const { workspace } = require('./board.cjs')

const DAILY_WIDGETS = [
  'research-overview',
  'manuscript-records',
  'literature-records',
  'paper-feed',
  'run-records',
  'meeting-records',
  'research-heatmap',
  'action-items',
]

async function scholarPass(page, check) {
  await openBoard(page)
  const snapshot = await workspace(page)
  const daily = snapshot.boards.find(board => board.title === '日常科研')
  const tools = snapshot.boards.find(board => board.title === '效率工具')
  if (daily === undefined) throw new Error('工作区里没有「日常科研」')
  if (tools === undefined) throw new Error('工作区里没有「效率工具」')
  const home = snapshot.boards.find(board => board.taskHome)
  check('科研工作台首屏以六张任务卡承载十四个组件', home?.instances.length === 14 && await page.locator('[data-task-id]').count() === 6)
  await page.locator('[data-original-layout]').selectOption(daily.id)
  check('日常科研按高频科研工作流铺卡', JSON.stringify(daily.instances.map(instance => instance.widget)) === JSON.stringify(DAILY_WIDGETS))
  const shared = daily.instances.filter(instance => instance.source === 'widget-board:records')
  check('七张科研卡共享记录，初始没有示例事实', shared.length === 7 && shared.every(instance => (instance.data?.records ?? []).length === 0))
  const frame = async (board, widget) => {
    const item = board.instances.find(instance => instance.widget === widget)
    if (item === undefined) throw new Error(`${board.title} 缺少 ${widget}`)
    const box = page.locator(`[data-instance="${item.id}"]`)
    await box.scrollIntoViewIfNeeded()
    return await frameOf(page, `[data-instance="${item.id}"] iframe`)
  }
  const overview = await frame(daily, 'research-overview')
  await overview.getByText('暂无待办。点「记一项」记录下一步。', { exact: true }).waitFor()
  check('没有外部服务也能在总览开始记录', await overview.getByRole('button', { name: '记一项', exact: true }).isEnabled())
  await overview.getByRole('button', { name: '记一项', exact: true }).click()
  await overview.getByLabel('行动项标题').fill('首次录入的合成行动项')
  await overview.getByLabel('行动项标题').press('Enter')
  await overview.getByText('首次录入的合成行动项', { exact: true }).waitFor()
  const actions = await frame(daily, 'action-items')
  await actions.getByText('首次录入的合成行动项', { exact: true }).waitFor()
  check('首次录入同步到行动项卡', true)

  await page.locator(`[data-dsh-scholar-board-tab="${tools.id}"]`).click()
  const links = await frame(tools, 'links')
  await links.locator('[data-role="rows"] [data-url]').first().waitFor()
  const urls = await links.locator('[data-role="rows"] [data-url]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-url')))
  check('效率工具学术入口保留五个公开站点', urls.length === 5 && urls.every(url => url.startsWith('https://')))

  // 后续冒烟只用组件画廊。先切过去，等科研卡卸载后再删除其它夹具。
  const gallery = snapshot.boards.find(board => board.title === '组件画廊')
  if (gallery === undefined) throw new Error('工作区里没有「组件画廊」')
  await page.locator(`[data-dsh-scholar-board-tab="${gallery.id}"]`).click()
  await page.locator(`[data-instance="${shared[0].id}"]`).waitFor({ state: 'detached' })
}

module.exports = { scholarPass }

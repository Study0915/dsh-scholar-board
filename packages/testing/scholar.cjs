#!/usr/bin/env node
'use strict'
/**
 * 首次打开学术看板：共享记录卡能直接使用，示例导航和正式记录分开。
 */
const { frameOf } = require('./frames.cjs')
const { openBoard } = require('./panel.cjs')
const { workspace } = require('./board.cjs')

const WIDGETS = ['research-overview', 'meeting-records', 'literature-records', 'manuscript-records', 'run-records', 'paper-feed', 'action-items', 'links']

async function scholarPass(page, check) {
  await openBoard(page)
  const snapshot = await workspace(page)
  const scholar = snapshot.boards.find(board => board.title === '学术看板')
  if (scholar === undefined) throw new Error('工作区里没有「学术看板」')
  await page.locator(`[data-dsh-scholar-board-tab="${scholar.id}"]`).click()
  check('新学术看板按科研任务顺序铺卡', JSON.stringify(scholar.instances.map(instance => instance.widget)) === JSON.stringify(WIDGETS))
  const shared = scholar.instances.filter(instance => instance.source === 'widget-board:records')
  check('六张科研卡共享记录，初始没有示例事实', shared.length === 6 && shared.every(instance => (instance.data?.records ?? []).length === 0))
  const frame = async widget => {
    const item = scholar.instances.find(instance => instance.widget === widget)
    if (item === undefined) throw new Error(`学术看板缺少 ${widget}`)
    const box = page.locator(`[data-instance="${item.id}"]`)
    await box.scrollIntoViewIfNeeded()
    return await frameOf(page, `[data-instance="${item.id}"] iframe`)
  }
  const overview = await frame('research-overview')
  await overview.getByText('暂无待办。点「记一项」记录下一步。', { exact: true }).waitFor()
  check('没有外部服务也能在总览开始记录', await overview.getByRole('button', { name: '记一项', exact: true }).isEnabled())
  await overview.getByRole('button', { name: '记一项', exact: true }).click()
  await overview.getByLabel('行动项标题').fill('首次录入的合成行动项')
  await overview.getByLabel('行动项标题').press('Enter')
  await overview.getByText('首次录入的合成行动项', { exact: true }).waitFor()
  const actions = await frame('action-items')
  await actions.getByText('首次录入的合成行动项', { exact: true }).waitFor()
  check('首次录入同步到行动项卡', true)
  const links = await frame('links')
  await links.locator('[data-role="rows"] [data-url]').first().waitFor()
  const urls = await links.locator('[data-role="rows"] [data-url]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-url')))
  check('学术入口保留五个公开站点', urls.length === 5 && urls.every(url => url.startsWith('https://')))
  // 后续冒烟只用组件画廊。先切过去，等科研卡卸载后再删除学术看板夹具。
  const gallery = snapshot.boards.find(board => board.title === '组件画廊')
  if (gallery === undefined) throw new Error('工作区里没有「组件画廊」')
  await page.locator(`[data-dsh-scholar-board-tab="${gallery.id}"]`).click()
  await page.locator(`[data-instance="${shared[0].id}"]`).waitFor({ state: 'detached' })
}

module.exports = { scholarPass }

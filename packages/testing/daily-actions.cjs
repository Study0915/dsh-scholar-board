#!/usr/bin/env node
'use strict'

const assert = require('node:assert/strict')
const { mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { openPage, scratchHome, start } = require('./dsh-web.cjs')
const { openBoard } = require('./panel.cjs')
const { addInstance, writeLayouts } = require('./board.cjs')
const { frameOf } = require('./frames.cjs')

const output = join(__dirname, '../../.debug/s27-daily-actions')
const title = '补齐低载信比仿真对照'

async function createRecord(page, instance, record) {
  const response = await page.request.post(new URL(`api/widget-board/instance/${instance}/call`, page.url()).toString(), {
    data: { capability: 'widget-board:records.write', args: { op: 'create', record } },
  })
  assert.equal(response.ok(), true, await response.text())
}

async function setup(page) {
  await openBoard(page)
  const response = await page.request.post(new URL('api/widget-board/boards', page.url()).toString(), {
    data: { title: '每日科研验证' },
  })
  assert.equal(response.ok(), true)
  const overviewId = await addInstance(page, 'research-overview')
  const actionsId = await addInstance(page, 'action-items')
  const themeId = await addInstance(page, 'light-switch')
  assert.ok(overviewId && actionsId && themeId)
  await writeLayouts(page, () => ({
    [overviewId]: { x: 0, y: 0, w: 2, h: 26 },
    [actionsId]: { x: 2, y: 0, w: 1, h: 26 },
    [themeId]: { x: 0, y: 30, w: 1, h: 14 },
  }))
  for (const record of [
    { kind: 'action', title: '检查数据划分', status: 'todo', due: { kind: 'date', date: '2025-11-20', timeZone: 'Asia/Shanghai' } },
    { kind: 'action', title: '补实验环境说明', status: 'blocked', blockedNote: '等待复现实验配置' },
    { kind: 'manuscript', title: '直接检测实验报告', stage: 'writing', due: { kind: 'date', date: '2099-12-03', timeZone: 'Asia/Shanghai' } },
  ]) await createRecord(page, overviewId, record)
  return { overviewId, actionsId, themeId }
}

async function card(page, id) {
  const selector = `[data-instance="${id}"] iframe`
  const frame = await frameOf(page, selector)
  await frame.getByText('检查数据划分', { exact: true }).waitFor()
  return frame
}

async function capture(page, overviewId, actionsId, themeId, prefix) {
  const boardCard = id => page.locator(`[data-instance="${id}"]`)
  const lamp = await frameOf(page, `[data-instance="${themeId}"] iframe`)
  for (const mode of ['light', 'dark']) {
    const dark = mode === 'dark'
    if (await page.evaluate(() => document.body.hasAttribute('data-ds-dark-theme')) !== dark) {
      await lamp.locator('.lamp__bulb').click()
      await page.waitForFunction(wanted => document.body.hasAttribute('data-ds-dark-theme') === wanted, dark)
    }
    await boardCard(overviewId).screenshot({ path: join(output, `${prefix}-overview-${mode}.png`) })
    await boardCard(actionsId).screenshot({ path: join(output, `${prefix}-actions-${mode}.png`) })
  }
  await lamp.locator('.lamp__bulb').click()
  await page.waitForFunction(() => !document.body.hasAttribute('data-ds-dark-theme'))
  await boardCard(overviewId).scrollIntoViewIfNeeded()
}

async function run() {
  mkdirSync(output, { recursive: true })
  const baseline = process.argv.includes('--baseline')
  const host = await start({ home: scratchHome('s27-actions') })
  let opened
  let secondary
  try {
    opened = await openPage(host.url, { reducedMotion: 'reduce' })
    const { page } = opened
    const { overviewId, actionsId, themeId } = await setup(page)
    const overview = await card(page, overviewId)
    const actions = await card(page, actionsId)
    await capture(page, overviewId, actionsId, themeId, baseline ? 'before' : 'after')
    if (baseline) return

    await overview.getByText('最近稿件期限', { exact: true }).waitFor()
    await overview.getByText('无期限', { exact: true }).first().waitFor()
    await overview.getByText('受阻 · 等待复现实验配置').waitFor()
    assert.equal(await actions.locator('.at__toolbar').isVisible(), false)
    secondary = await openPage(host.url)
    await openBoard(secondary.page)
    const secondActions = await card(secondary.page, actionsId)

    await overview.getByRole('button', { name: '记一项', exact: true }).click()
    const quick = overview.getByRole('dialog', { name: '记一项', exact: true })
    const input = quick.getByLabel('行动项标题', { exact: true })
    await input.fill(title)
    await input.press('Enter')
    await quick.waitFor({ state: 'hidden' })
    await overview.getByText(title, { exact: true }).waitFor()
    await actions.getByText(title, { exact: true }).waitFor()
    await secondActions.getByText(title, { exact: true }).waitFor()
    await overview.getByRole('button', { name: `完成 · ${title}`, exact: true }).click()
    await overview.getByText(title, { exact: true }).waitFor({ state: 'hidden' })
    await secondActions.getByText(title, { exact: true }).waitFor({ state: 'hidden' })
    await actions.getByRole('button', { name: '全部记录', exact: true }).click()
    await actions.getByRole('tab', { name: '已完成', exact: true }).click()
    await actions.getByText(title, { exact: true }).waitFor()
    await actions.getByRole('button', { name: `重开 · ${title}`, exact: true }).click()
    await secondActions.getByText(title, { exact: true }).waitFor()
    await actions.getByRole('button', { name: '返回待办', exact: true }).click()
    await actions.getByRole('button', { name: '记一项', exact: true }).click()
    const direct = actions.getByLabel('标题', { exact: true })
    await direct.fill('整理组会材料')
    await direct.press('Enter')
    await direct.waitFor({ state: 'hidden' })
    await overview.getByText('整理组会材料', { exact: true }).waitFor()
    console.log('PASS 快捷记录、跨窗口同步、就地完成、回查与重开')

    await actions.getByRole('button', { name: '记一项', exact: true }).click()
    const draftTitle = '合成草稿：复查运行指标'
    const draftSaved = page.waitForResponse(response => {
      if (!response.url().endsWith(`/instance/${actionsId}/state`) || !response.ok()) return false
      return typeof response.request().postDataJSON()?.patch?.draftIds?.new === 'string'
    })
    await direct.fill(draftTitle)
    await draftSaved
    await secondary.page.reload({ waitUntil: 'domcontentloaded' })
    await openBoard(secondary.page)
    const reloaded = await card(secondary.page, actionsId)
    await reloaded.getByRole('button', { name: '记一项', exact: true }).click()
    await reloaded.locator('[data-role="detail-state"]').filter({ hasText: '已恢复上次未保存的内容。' }).waitFor()
    assert.equal(await reloaded.getByLabel('标题', { exact: true }).inputValue(), draftTitle)
    console.log('PASS 行动项的草稿在卡片重新挂载后可继续编辑')
  } finally {
    try {
      await opened?.close()
      await secondary?.close()
    } finally {
      host.stop()
    }
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})

#!/usr/bin/env node
'use strict'
const assert = require('node:assert/strict')
const { openPage, scratchHome, start } = require('./dsh-web.cjs')
const { openBoard } = require('./panel.cjs')
const { addInstance, writeLayouts } = require('./board.cjs')
const { frameOf } = require('./frames.cjs')

async function run() {
  const host = await start({ home: scratchHome('s29-runs') })
  let opened
  try {
    opened = await openPage(host.url, { reducedMotion: 'reduce' })
    const { page } = opened
    const post = async (path, data) => {
      const response = await page.request.post(new URL(`api/widget-board/${path}`, page.url()).toString(), { data })
      assert.equal(response.ok(), true, await response.text())
      return await response.json()
    }
    await openBoard(page)
    await post('boards', { title: '运行比较验证' })
    const runs = await addInstance(page, 'run-records')
    const comparison = await addInstance(page, 'run-comparison')
    await writeLayouts(page, () => ({
      [runs]: { x: 0, y: 0, w: 1, h: 26 },
      [comparison]: { x: 1, y: 0, w: 2, h: 26 },
    }))
    for (const [title, snr, latency] of [['基线运行', '11', '2'], ['对照运行', '12', '4']]) {
      const record = { kind: 'run', title, status: 'succeeded', metrics: [{ name: 'SNR', value: snr, unit: 'dB' }, { name: 'Latency', value: latency, unit: 'ms' }] }
      await post(`instance/${runs}/call`, { capability: 'widget-board:records.write', args: { op: 'create', record } })
    }
    const saved = await frameOf(page, `[data-instance="${runs}"] iframe`)
    await saved.getByText('Latency 4 ms', { exact: true }).waitFor()
    const compare = await frameOf(page, `[data-instance="${comparison}"] iframe`)
    await compare.locator('[data-action="choose"]').click()
    await compare.getByRole('checkbox', { name: '基线运行', exact: true }).check()
    await compare.getByRole('checkbox', { name: '对照运行', exact: true }).check()
    await compare.locator('[data-action="pick-done"]').click()
    const select = compare.getByLabel('显示指标', { exact: true })
    const metrics = compare.locator('[data-role="metrics-body"]')
    await metrics.locator('tr:visible').first().waitFor()
    assert.equal(await metrics.locator('tr:visible').count(), 1)
    const conditions = compare.locator('[data-role="conditions-wrap"]')
    assert.equal(await conditions.locator('table').isVisible(), false)
    await conditions.locator('summary').click()
    assert.equal(await conditions.locator('table').isVisible(), true)
    await select.selectOption({ label: '全部指标' })
    assert.equal(await metrics.locator('tr:visible').count(), 2)
    await saved.getByRole('button', { name: /对照运行/ }).click()
    await saved.getByRole('button', { name: '记结果', exact: true }).click()
    assert.equal(await saved.locator('[data-action="add-result"]:focus').count(), 1)
    console.log('PASS 运行指标摘要、比较筛选、完整口径和记录结果入口')
  } finally {
    try { await opened?.close() } finally { host.stop() }
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })

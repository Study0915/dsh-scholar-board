#!/usr/bin/env node
'use strict'
const assert = require('node:assert/strict')
const { withRecordBoard } = require('./record-board.cjs')

async function run() {
  await withRecordBoard('s29-runs', '运行比较验证', ['run-records', 'run-comparison'], async ({ ids: [runs], frames: [saved, compare], post }) => {
    for (const [title, snr, latency] of [['基线运行', '11', '2'], ['对照运行', '12', '4']]) {
      const record = { kind: 'run', title, status: 'succeeded', metrics: [{ name: 'SNR', value: snr, unit: 'dB' }, { name: 'Latency', value: latency, unit: 'ms' }] }
      await post(`instance/${runs}/call`, { capability: 'widget-board:records.write', args: { op: 'create', record } })
    }
    await saved.getByText('Latency 4 ms', { exact: true }).waitFor()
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
  })
}
run().catch(error => { console.error(error); process.exitCode = 1 })

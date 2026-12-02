#!/usr/bin/env node
'use strict'
const assert = require('node:assert/strict')
const { mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { addInstance } = require('./board.cjs')
const { frameOf } = require('./frames.cjs')
const { withRecordBoard } = require('./record-board.cjs')

const due = { kind: 'date', date: '2099-12-05', timeZone: 'Asia/Shanghai' }
const cases = [
  ['topic-records', { kind: 'topic', title: '低载信比研究课题', questions: [{ id: 'question-1', text: '检验采样偏移影响', status: 'open' }] }, '检验采样偏移影响'],
  ['research-records', { kind: 'research', title: '合成仿真记录', method: 'simulation', conclusion: '相同预算下再复测' }, '相同预算下再复测'],
  ['thesis-records', { kind: 'thesis', title: '学位论文样例', chapters: [{ id: 'chapter-1', title: '背景', status: 'done' }, { id: 'chapter-2', title: '方法', status: 'drafting' }] }, '学位论文样例'],
  ['project-records', { kind: 'project', title: '合成交付项目', deliverables: [{ id: 'delivery-1', name: '评估报告', version: 'v0.2', status: 'review' }] }, '评估报告'],
  ['member-records', { kind: 'member', title: '实验同学甲', role: '验证负责人', enabled: true }, '验证负责人'],
  ['course-records', { kind: 'course', title: '合成信号处理课程', term: { label: '合成学期' }, work: [{ id: 'work-1', kind: 'assignment', title: '第 4 次作业', status: 'todo', due }] }, '第 4 次作业'],
  ['chore-records', { kind: 'chore', title: '整理会议材料', category: '会务', status: 'todo', due }, '整理会议材料'],
]

withRecordBoard('record-polish', '记录卡逐张验证', cases.map(entry => entry[0]), async ({ ids, frames, page, post }) => {
  for (const [index, [widget, record, content]] of cases.entries()) {
    const id = ids[index]
    const card = frames[index]
    await page.locator(`[data-instance="${id}"]`).scrollIntoViewIfNeeded()
    await card.locator('[data-action="new"]').click()
    const title = card.locator('[data-role="detail"] [data-field="title-input"]')
    await title.waitFor()
    assert.equal(await title.inputValue(), '')
    await card.locator('[data-action="back"]').click()
    await post(`instance/${id}/call`, { capability: 'widget-board:records.write', args: { op: 'create', record } })
    await card.getByText(content, { exact: widget !== 'project-records' && widget !== 'course-records' }).first().waitFor()
    const browse = card.locator('.w-record-browse')
    assert.equal(await browse.locator('input[type="search"]').isVisible(), false)
    await browse.locator('summary').click()
    assert.equal(await browse.locator('input[type="search"]').isVisible(), true)
    await browse.locator('summary').click()
    if (widget === 'thesis-records') {
      const meter = card.getByRole('progressbar')
      assert.equal(await meter.getAttribute('value'), '1')
      assert.equal(await meter.getAttribute('max'), '2')
    }
    if (widget === 'course-records') {
      await card.getByRole('button', { name: /第 4 次作业/ }).click()
      assert.equal(await card.locator('[data-work-id="work-1"] [data-part="status"]:focus').count(), 1)
      await card.locator('[data-action="back"]').click()
    }
    if (widget === 'chore-records') {
      await card.locator('[data-row-action="update"]').click()
      await card.locator('[data-row-action="archive"]').waitFor()
      const { result } = await post(`instance/${id}/call`, { capability: 'widget-board:records.read', args: { kind: 'chore' } })
      assert.equal(result.records[0].status, 'done')
    }
    console.log(`PASS ${widget} 卡面和记录入口`)
  }
  if (process.argv.includes('--screenshots')) await captureCards(page, ids)
}).catch(error => { console.error(error); process.exitCode = 1 })

async function captureCards(page, ids) {
  const output = join(__dirname, '../../.debug/record-cards')
  mkdirSync(output, { recursive: true })
  const lampId = await addInstance(page, 'light-switch')
  const box = page.locator(`[data-instance="${lampId}"]`)
  await box.scrollIntoViewIfNeeded()
  const lamp = await frameOf(page, `[data-instance="${lampId}"] iframe`)
  for (const mode of ['light', 'dark']) {
    const expectedDark = mode === 'dark'
    if (await page.evaluate(() => document.body.hasAttribute('data-ds-dark-theme')) !== expectedDark) {
      await lamp.locator('.lamp__bulb').click()
      await page.waitForFunction(dark => document.body.hasAttribute('data-ds-dark-theme') === dark, expectedDark)
    }
    for (const [index, id] of ids.entries()) {
      await page.locator(`[data-instance="${id}"]`).screenshot({ path: join(output, `${cases[index][0]}-${mode}.png`) })
    }
  }
  await page.setViewportSize({ width: 640, height: 900 })
  await page.waitForFunction(() => document.querySelector('[data-dsh-scholar-board-columns]')?.getAttribute('data-dsh-scholar-board-columns') === '1')
  for (const [index, id] of ids.entries()) {
    await page.locator(`[data-instance="${id}"]`).screenshot({ path: join(output, `${cases[index][0]}-narrow.png`) })
  }
}

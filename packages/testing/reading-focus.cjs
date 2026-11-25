#!/usr/bin/env node
'use strict'
const assert = require('node:assert/strict')
const { withRecordBoard } = require('./record-board.cjs')

async function run() {
  await withRecordBoard('s28-reading', '文献阅读验证', ['paper-feed', 'literature-records'], async ({ ids: [feed, reader], frames: [feedFrame, readerFrame], post, problems }) => {
    const call = (instance, capability, args) => post(`instance/${instance}/call`, { capability, args })
    const paper = '合成样例：光检测仿真'
    const excerpt = '这是一条用于验证文献卡的摘要。'
    await post(`instance/${feed}/data`, { data: { feed: { entry: [{ title: paper, published: '2026-11-24T02:00:00Z', summary: excerpt, link: [{ '@_rel': 'alternate', '@_href': 'https://arxiv.org/abs/2611.08850v1' }] }] } } })
    assert.equal(await feedFrame.getByText(excerpt, { exact: true }).isVisible(), false)
    await feedFrame.getByText('摘要', { exact: true }).click()
    await feedFrame.getByText(excerpt, { exact: true }).waitFor()
    await feedFrame.getByRole('button', { name: '加入待读', exact: true }).click()
    await feedFrame.getByRole('button', { name: '已加入 · 查看', exact: true }).waitFor()
    await readerFrame.getByRole('button', { name: '开始阅读', exact: true }).click()
    await readerFrame.getByRole('button', { name: '记一条笔记', exact: true }).click()
    const dialog = readerFrame.getByRole('dialog', { name: '记一条笔记' })
    await dialog.getByLabel('阅读位置（可选）', { exact: true }).fill('第 4 页，图 2')
    await dialog.getByLabel('笔记', { exact: true }).fill('确认光强归一化的分母定义。')
    await dialog.getByRole('button', { name: '保存', exact: true }).click()
    await dialog.waitFor({ state: 'hidden', timeout: 8000 }).catch(async error => {
      console.error(await dialog.locator('[role="status"]').textContent(), problems)
      throw error
    })
    await readerFrame.getByText('第 4 页，图 2', { exact: true }).waitFor()
    const { result } = await call(reader, 'widget-board:records.read', { kind: 'literature', search: paper })
    const record = result.records[0]
    assert.equal(record.stage, 'reading')
    assert.equal(record.reading[0].note, '确认光强归一化的分母定义。')
    assert.equal(record.understanding, undefined)
    await readerFrame.getByRole('button', { name: '全部文献', exact: true }).click()
    await readerFrame.getByRole('searchbox').waitFor()
    console.log('PASS 展开摘要、加入待读、开始阅读、追加笔记与宿主存储')
  })
}

run().catch(error => { console.error(error); process.exitCode = 1 })

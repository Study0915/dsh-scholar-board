#!/usr/bin/env node
'use strict'
const assert = require('node:assert/strict')
const { withRecordBoard } = require('./record-board.cjs')

withRecordBoard('s30-meeting', '组会与稿件验证', ['meeting-records', 'manuscript-records'], async ({ ids: [meeting, manuscript], frames: [meetingFrame, manuscriptFrame], post }) => {
  const write = (instance, record) => post(`instance/${instance}/call`, { capability: 'widget-board:records.write', args: { op: 'create', record } })
  await write(meeting, {
    kind: 'meeting',
    title: '合成组会：解释仿真结果',
    openQuestions: '复测低载信比下的误码率',
    date: { kind: 'date', date: '2026-11-24', timeZone: 'Asia/Shanghai' },
  })
  await write(manuscript, {
    kind: 'manuscript',
    title: '合成稿件：仿真结果',
    stage: 'revision',
    due: { kind: 'date', date: '2026-12-03', timeZone: 'Asia/Shanghai' },
  })
  await meetingFrame.getByRole('button', { name: '准备下次组会', exact: true }).click()
  await meetingFrame.locator('[data-role="derived"]:visible').waitFor()
  assert.equal(await meetingFrame.locator('[data-field="topics"]').inputValue(), '复测低载信比下的误码率')
  await manuscriptFrame.getByRole('button', { name: '查看修回', exact: true }).click()
  assert.equal(await manuscriptFrame.locator('[data-role="revisions-section"]:focus').count(), 1)
  console.log('PASS 从上次组会准备草稿，稿件直达修回')
}).catch(error => { console.error(error); process.exitCode = 1 })

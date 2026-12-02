'use strict'
const assert = require('node:assert/strict')
const { openPage, scratchHome, start } = require('./dsh-web.cjs')
const { openBoard } = require('./panel.cjs')
const { addInstance, writeLayouts } = require('./board.cjs')
const { frameOf } = require('./frames.cjs')

async function withRecordBoard(name, title, widgets, check) {
  const host = await start({ home: scratchHome(name) })
  let opened
  try {
    opened = await openPage(host.url, { reducedMotion: 'reduce' })
    const { page } = opened
    const post = async (route, data) => {
      const response = await page.request.post(new URL(`api/widget-board/${route}`, page.url()).toString(), { data })
      assert.equal(response.ok(), true, await response.text())
      return await response.json()
    }
    await openBoard(page)
    await post('boards', { title })
    const ids = []
    for (const widget of widgets) ids.push(await addInstance(page, widget))
    assert.ok(ids.every(Boolean))
    await writeLayouts(page, () => Object.fromEntries(ids.map((id, index) => [id, {
      x: index % 2, y: 28 * Math.floor(index / 2), w: index % 2 === 0 ? 1 : 2, h: 26,
    }])))
    const frames = await Promise.all(ids.map(id => frameOf(page, `[data-instance="${id}"] iframe`)))
    await check({ ids, frames, page, post, problems: opened.problems })
  } finally {
    try { await opened?.close() } finally { host.stop() }
  }
}
module.exports = { withRecordBoard }

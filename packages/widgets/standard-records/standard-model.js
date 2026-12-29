/* 每行代表一个版本。核查状态只取人工填写的日期，排序沿用宿主的最近更新顺序。 */
;(function () {
  'use strict'

  function editionOf(record) {
    const release = record.release || ''
    return [
      [record.organization, record.number].join(' '),
      /^\d+$/.test(release) ? 'Rel. ' + release : release,
      /^\d/.test(record.version) ? 'v' + record.version : record.version,
    ].filter(Boolean).join(' · ')
  }

  function inView(record, view) {
    if (record.kind !== 'standard') return false
    if (record.deletedAt) return view === 'trash'
    if (record.archived) return view === 'archived'
    return view === 'active' || (view === 'pending' && !record.checkedAt)
  }

  function normalize(value) {
    return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
  }

  function hit(record, query) {
    const edition = editionOf(record)
    const basic = { edition, tab: 'basic', hint: '' }
    const sections = record.sections || []
    const changes = record.changes || []
    if (!query) {
      basic.hint = sections.at(-1)?.location || changes.at(-1)?.number || ''
      return basic
    }
    const matches = text => text && normalize(text).includes(query)
    if ([edition, record.title, record.publishedAt, record.checkedAt].some(matches)) return basic
    for (const section of sections) {
      const { location, question, design, understanding } = section
      const found = [location, question, design, understanding].find(matches)
      if (found) return { edition, tab: 'sections', entryId: section.id, hint: location }
    }
    for (const change of changes) {
      const number = /^cr/i.test(change.number) ? change.number : 'CR ' + change.number
      if ([number, change.summary, change.impact].some(matches)) return { edition, tab: 'changes', entryId: change.id, hint: number }
    }
    return null
  }

  function viewRows(records, view, text) {
    const query = normalize(text)
    const rows = []
    for (const record of records) {
      if (!inView(record, view)) continue
      const result = hit(record, query)
      if (result) rows.push({ record, ...result })
    }
    return rows
  }

  globalThis.StandardRecords = { viewRows }
})()

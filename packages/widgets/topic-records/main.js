/* 研究课题卡主脚本（D7、D36）：展示课题状态、当前判断摘要与待解小问计数。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.tp')
  if (!card) return
  var copy = root.TopicRecordsCopy
  var pure = root.TopicRecords
  var widget = window.widget
  var sc = widget && widget.scholar
  function t(k, v) { return sc ? sc.t(copy, k, v) : k }
  function el(tag, c, x) { return sc ? sc.el(tag, c, x) : document.createElement(tag) }
  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    count: card.querySelector('[data-role="count"]'),
    create: card.querySelector('[data-action="create"]'),
    views: card.querySelector('[data-role="views"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    status: card.querySelector('[data-role="status"]'),
  }
  var records = []
  var view = 'active'
  var feed = null
  function applyLabels() {
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var k = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = k; nodes.kicker.hidden = !k
    nodes.create.textContent = '+ ' + t('new'); nodes.retry.textContent = t('retry')
    nodes.views.querySelectorAll('[data-view]').forEach(function (b) { b.textContent = t(b.dataset.view) })
  }
  function render() {
    var zh = sc ? sc.isZh() : true
    var trashed = pure.viewRows(records, 'trash')
    var tt = nodes.views.querySelector('[data-view="trash"]')
    if (tt) tt.hidden = trashed.length === 0 && view !== 'trash'
    var rows = pure.viewRows(records, view)
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'; nodes.retry.hidden = true
      nodes.note.textContent = t(view === 'archived' ? 'emptyArchived' : view === 'trash' ? 'emptyTrash' : 'emptyActive')
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item) {
      var li = el('li', 'sc-row'); li.dataset.id = item.id
      var main = el('button', 'sc-row__main'); main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      var st = pure.statusOf(item)
      meta.appendChild(el('span', 'sc-tag', t(pure.statusKey(st))))
      var counts = pure.questionCounts(item)
      if (counts.open > 0) {
        var qTag = el('span', 'sc-tag', zh ? counts.open + ' 问待解' : counts.open + ' open Q')
        qTag.dataset.tone = 'warn'; meta.appendChild(qTag)
      }
      var sum = pure.summaryOf(item, '')
      if (sum) meta.appendChild(el('span', '', sum.slice(0, 72)))
      main.appendChild(meta)
      main.addEventListener('click', function () { if (sc) sc.open({ kind: 'topic', id: item.id, mode: 'edit' }) })
      li.appendChild(main); nodes.list.appendChild(li)
    })
  }
  nodes.create.addEventListener('click', function () { if (sc) sc.open({ kind: 'topic', mode: 'create' }) })
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    render()
  })
  nodes.retry.addEventListener('click', function () { card.dataset.state = 'loading'; nodes.retry.hidden = true; if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({ kind: 'topic', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

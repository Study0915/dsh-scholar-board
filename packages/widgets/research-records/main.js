/* 研究记录卡主脚本（D7、D36）：展示方法标签、结论摘要与证据条数，点击在右侧抽屉完整编辑。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.rs')
  if (!card) return
  var copy = root.ResearchRecordsCopy
  var pure = root.ResearchRecords
  var widget = window.widget
  var sc = widget && widget.scholar
  function t(k, v) { return sc ? sc.t(copy, k, v) : k }
  function el(tag, c, x) { return sc ? sc.el(tag, c, x) : document.createElement(tag) }
  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    count: card.querySelector('[data-role="count"]'),
    create: card.querySelector('[data-action="create"]'),
    sr: card.querySelector('[data-role="sr"]'),
    views: card.querySelector('[data-role="views"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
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
    var rows = pure.viewRows(records, view, '')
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
      meta.appendChild(el('span', 'sc-tag', t(pure.methodKey(pure.methodOf(item)))))
      var ev = pure.evidenceCount(item)
      if (ev > 0) meta.appendChild(el('span', 'sc-tag', zh ? ev + ' 证据' : ev + ' evidence'))
      var sum = pure.summaryOf(item, '')
      if (sum) meta.appendChild(el('span', '', sum.slice(0, 72)))
      main.appendChild(meta)
      main.addEventListener('click', function () { if (sc) sc.open({ kind: 'research', id: item.id, mode: 'edit' }) })
      li.appendChild(main)
      if (view === 'active') {
        var run = el('button', 'sc-btn sc-btn--xs sc-preview-hide', sc.isZh() ? '新建运行' : 'New run')
        run.type = 'button'
        run.addEventListener('click', function () {
          sc.open({ kind: 'run', mode: 'create', prefill: {
            title: item.title, status: 'planned', plan: { kind: 'research', id: item.id },
          } }).catch(function (error) { nodes.sr.textContent = error.message })
        })
        li.appendChild(run)
      }
      nodes.list.appendChild(li)
    })
  }
  nodes.create.addEventListener('click', function () { if (sc) sc.open({ kind: 'research', mode: 'create' }) })
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    render()
  })
  nodes.retry.addEventListener('click', function () { card.dataset.state = 'loading'; nodes.retry.hidden = true; if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({ views: nodes.views, kind: 'research', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

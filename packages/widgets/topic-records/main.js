/* 研究课题卡主脚本（D7、D36）：展示研究问题、当前判断、下一步与小问状态。 */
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
    emptyTitle: card.querySelector('.tp__empty-title'),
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
  function line(list, label, value, state) {
    if (!value) return
    var row = el('span', 'tp__line')
    if (state) row.dataset.state = state
    var text = el('span', 'tp__text', value)
    text.title = value
    row.append(el('span', 'tp__label', label), text)
    list.append(row)
  }

  function detail(main, item, preview, zh) {
    var list = el('span', 'tp__detail')
    line(list, t('question'), pure.textOf(item, 'question'))
    line(list, t('judgment'), pure.textOf(item, 'judgment'))
    line(list, t('nextStep'), pure.textOf(item, 'nextStep'))
    preview.entries.forEach(function (entry) {
      var label = t(entry.status === 'unknown' ? 'unknown' : pure.statusKey(entry.status))
      line(list, label, entry.text, entry.status)
    })
    if (list.childElementCount) main.append(list)
    if (preview.remaining) {
      main.append(el('span', 'tp__more', zh ? '另有 ' + preview.remaining + ' 个小问' : '+' + preview.remaining + ' more'))
    }
  }

  function topicRow(main, item, expanded, zh) {
    var preview = pure.questionPreview(item)
    var heading = el('span', 'tp__heading')
    var title = el('span', 'sc-row__title', item.title)
    title.title = item.title
    heading.append(title)
    if (preview.open) {
      var tag = el('span', 'sc-tag', zh ? preview.open + ' 问待解' : preview.open + ' open')
      tag.dataset.tone = 'warn'
      heading.append(tag)
    }
    main.append(heading)
    if (expanded) detail(main, item, preview, zh)
    else {
      var summary = pure.summaryOf(item, '')
      if (summary) main.append(el('span', 'sc-row__meta', summary.slice(0, 72)))
    }
  }

  function render() {
    var zh = sc ? sc.isZh() : true
    var inTask = document.documentElement.hasAttribute('data-task')
    var rows = pure.viewRows(records, view)
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'; nodes.retry.hidden = true
      nodes.emptyTitle.textContent = zh ? '梳理研究问题' : 'Outline your research'
      nodes.note.textContent = t(view === 'archived' ? 'emptyArchived' : view === 'trash' ? 'emptyTrash' : 'emptyActive')
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item, index) {
      var li = el('li', 'sc-row'); li.dataset.id = item.id
      var main = el('button', 'sc-row__main'); main.type = 'button'
      topicRow(main, item, inTask && view === 'active' && index === 0, zh)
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
  if (sc) feed = sc.bindRecords({ views: nodes.views, kind: 'topic', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

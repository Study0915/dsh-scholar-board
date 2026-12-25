/* 其他事务卡主脚本（D7、D36）：勾选直接完成、底部回车速记，点击在右侧抽屉编辑类别与说明。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.chr')
  if (!card) return
  var copy = root.ChoreRecordsCopy
  var pure = root.ChoreRecords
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
    quickForm: card.querySelector('[data-role="quick-form"]'),
    quickTitle: card.querySelector('[data-field="quick-title"]'),
  }
  var records = []
  var view = 'active'
  var pending = new Set()
  var busy = false
  var feed = null
  function applyLabels() {
    var zh = sc ? sc.isZh() : true
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var k = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = k; nodes.kicker.hidden = !k
    nodes.create.textContent = '+ ' + t('new'); nodes.retry.textContent = t('retry')
    nodes.quickTitle.placeholder = zh ? '记一件杂事，回车保存…' : 'Add errand, press Enter…'
    nodes.views.querySelectorAll('[data-view]').forEach(function (b) { b.textContent = t(b.dataset.view === 'done' ? 'choreDone' : b.dataset.view) })
  }
  function toggle(item) {
    if (!widget || pending.has(item.id)) return
    pending.add(item.id)
    render()
    widget.call('widget-board:records.write', { op: 'update', id: item.id, expectedRevision: item.revision, patch: { status: item.status === 'done' ? 'todo' : 'done' } }).then(function () {
      pending.delete(item.id); if (feed) feed.refresh()
    }, function (e) { pending.delete(item.id); nodes.status.textContent = String(e); nodes.status.hidden = false; render() })
  }
  function render() {
    var zh = sc ? sc.isZh() : true
    var trashed = pure.viewRows(records, 'trash', 'all', '')
    var tt = nodes.views.querySelector('[data-view="trash"]')
    if (tt) tt.hidden = trashed.length === 0 && view !== 'trash'
    var rows = pure.viewRows(records, view === 'done' ? 'active' : view, 'all', '')
    if (view === 'active') rows = rows.filter(function (r) { return r.status !== 'done' && r.status !== 'cancelled' })
    else if (view === 'done') rows = rows.filter(function (r) { return r.status === 'done' || r.status === 'cancelled' })
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'; nodes.retry.hidden = true
      nodes.note.textContent = view === 'done'
        ? (zh ? '还没有完成的事务。' : 'No completed tasks yet.')
        : t(view === 'archived' ? 'emptyArchived' : view === 'trash' ? 'emptyTrash' : 'emptyActive')
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item) {
      var done = item.status === 'done' || item.status === 'cancelled'
      var li = el('li', 'sc-row'); li.dataset.id = item.id
      if (done) li.dataset.done = 'true'
      if (view !== 'trash') {
        var chk = el('button', 'sc-check'); chk.type = 'button'
        chk.setAttribute('role', 'checkbox'); chk.setAttribute('aria-checked', String(item.status === 'done'))
        chk.disabled = pending.has(item.id); chk.setAttribute('aria-label', item.title)
        chk.addEventListener('click', function () { toggle(item) })
        li.appendChild(chk)
      }
      var main = el('button', 'sc-row__main'); main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      var cat = pure.categoryOf(item)
      if (cat) meta.appendChild(el('span', 'sc-tag', cat))
      if (item.due && sc) {
        var cd = sc.countdown(item.due, zh)
        var dTag = el('span', 'sc-tag', cd.label); dTag.dataset.tone = cd.tone; meta.appendChild(dTag)
      }
      if (meta.childNodes.length > 0) main.appendChild(meta)
      main.addEventListener('click', function () { if (sc) sc.open({ kind: 'chore', id: item.id, mode: 'edit' }) })
      li.appendChild(main); nodes.list.appendChild(li)
    })
  }
  function submitQuick() {
    var title = nodes.quickTitle.value.trim(); if (!title || !widget || busy) return
    busy = true
    widget.call('widget-board:records.write', { op: 'create', record: { kind: 'chore', title: title, status: 'todo' } }).then(function () {
      busy = false; nodes.quickTitle.value = ''; if (feed) feed.refresh()
    }, function (err) { busy = false; nodes.status.textContent = String(err); nodes.status.hidden = false })
  }
  nodes.quickTitle.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitQuick() }
  })
  var quickSubmit = card.querySelector('[data-action="quick-submit"]')
  if (quickSubmit) quickSubmit.addEventListener('click', submitQuick)
  nodes.create.addEventListener('click', function () { if (sc) sc.open({ kind: 'chore', mode: 'create' }) })
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    render()
  })
  nodes.retry.addEventListener('click', function () { card.dataset.state = 'loading'; nodes.retry.hidden = true; if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({ kind: 'chore', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

/* 成员目录卡主脚本（D7、D36）：精简名录与单步启停切换，点击成员在右侧抽屉编辑角色与备注。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.mem')
  if (!card) return
  var copy = root.MemberRecordsCopy
  var pure = root.MemberRecords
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
    var zh = sc ? sc.isZh() : true
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var k = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = k; nodes.kicker.hidden = !k
    nodes.create.textContent = '+ ' + t('new'); nodes.retry.textContent = t('retry')
    var map = { active: zh ? '启用' : 'Enabled', disabled: zh ? '停用' : 'Disabled', trash: t('trash') }
    nodes.views.querySelectorAll('[data-view]').forEach(function (b) { b.textContent = map[b.dataset.view] || t(b.dataset.view) })
  }
  function render() {
    var zh = sc ? sc.isZh() : true
    var trashed = pure.viewRows(records, 'trash')
    var tt = nodes.views.querySelector('[data-view="trash"]')
    if (tt) tt.hidden = trashed.length === 0 && view !== 'trash'
    var rows = pure.viewRows(records, view === 'disabled' ? 'active' : view).filter(function (r) {
      if (view === 'trash') return true
      return view === 'disabled' ? !pure.enabledOf(r) : pure.enabledOf(r)
    })
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'; nodes.retry.hidden = true
      nodes.note.textContent = t(view === 'trash' ? 'emptyTrash' : 'emptyActive')
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item) {
      var li = el('li', 'sc-row'); li.dataset.id = item.id
      var main = el('button', 'sc-row__main'); main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', pure.nameOf(item)))
      var role = pure.roleOf(item)
      if (role) main.appendChild(el('span', 'sc-row__meta', role))
      main.addEventListener('click', function () { if (sc) sc.open({ kind: 'member', id: item.id, mode: 'edit' }) })
      li.appendChild(main)
      if (view !== 'trash') {
        var enabled = pure.enabledOf(item)
        var toggle = el('button', 'sc-btn sc-btn--xs sc-btn--ghost sc-preview-hide', enabled ? (zh ? '停用' : 'Disable') : (zh ? '启用' : 'Enable'))
        toggle.type = 'button'
        toggle.addEventListener('click', function () {
          widget.call('widget-board:records.write', { op: 'update', id: item.id, expectedRevision: item.revision, patch: { enabled: !enabled } }).then(function () { if (feed) feed.refresh() }, function (e) { nodes.status.textContent = String(e); nodes.status.hidden = false })
        })
        li.appendChild(toggle)
      }
      nodes.list.appendChild(li)
    })
  }
  nodes.create.addEventListener('click', function () { if (sc) sc.open({ kind: 'member', mode: 'create' }) })
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    render()
  })
  nodes.retry.addEventListener('click', function () { card.dataset.state = 'loading'; nodes.retry.hidden = true; if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({ kind: 'member', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

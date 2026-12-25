/*
 * 行动项卡主脚本（D7、D36）：勾选直接完成或恢复，底部单行回车速记，
 * 点击任意行在右侧抽屉编辑完整期限、阻碍与关联来源。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.act')
  if (!card) return

  var copy = root.ActionItemsCopy
  var pure = root.ActionItems
  var widget = window.widget
  var sc = widget && widget.scholar

  function t(key, vars) { return sc ? sc.t(copy, key, vars) : key }
  function el(tag, cls, text) { return sc ? sc.el(tag, cls, text) : document.createElement(tag) }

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
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var currentView = 'active'
  var pending = new Set()
  var busy = false
  var feed = null

  function setStatus(msg, tone) {
    nodes.status.textContent = msg || ''
    nodes.status.hidden = !msg
    nodes.status.dataset.tone = tone || 'neutral'
    nodes.sr.textContent = msg || ''
  }

  function applyLabels() {
    var zh = sc ? sc.isZh() : true
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var kicker = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = kicker
    nodes.kicker.hidden = !kicker
    nodes.create.textContent = '+ ' + t('new')
    nodes.retry.textContent = t('retry')
    nodes.quickTitle.placeholder = zh ? '记一项行动，回车保存…' : 'Add action, press Enter…'
    nodes.quickTitle.setAttribute('aria-label', zh ? '行动项标题' : 'Action title')
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) {
      tab.textContent = t(tab.dataset.view)
    })
  }

  function toggleItem(item) {
    if (!widget || pending.has(item.id)) return
    pending.add(item.id)
    var nextStatus = item.status === 'done' ? 'todo' : 'done'
    render()
    widget.call('widget-board:records.write', {
      op: 'update',
      id: item.id,
      expectedRevision: item.revision,
      patch: { status: nextStatus },
    }).then(function () {
      pending.delete(item.id)
      setStatus(t('saved'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      pending.delete(item.id)
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
      render()
    })
  }

  function render() {
    var zh = sc ? sc.isZh() : true
    var trashed = pure.viewRows(records, 'trash', 'all', Date.now())
    var trashTab = nodes.views.querySelector('[data-view="trash"]')
    if (trashTab) trashTab.hidden = trashed.length === 0 && currentView !== 'trash'

    var rows = pure.viewRows(records, currentView, 'all', Date.now())
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'
      nodes.retry.hidden = true
      var emptyKey = currentView === 'done' ? 'emptyDone' : currentView === 'archived' ? 'emptyArchived' : currentView === 'trash' ? 'emptyTrash' : 'emptyActive'
      nodes.note.textContent = t(emptyKey)
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item) {
      var done = item.status === 'done' || item.status === 'cancelled'
      var li = el('li', 'sc-row')
      li.dataset.id = item.id
      if (done) li.dataset.done = 'true'
      if (currentView !== 'trash') {
        var chk = el('button', 'sc-check')
        chk.type = 'button'
        chk.setAttribute('role', 'checkbox')
        chk.setAttribute('aria-checked', String(item.status === 'done'))
        chk.disabled = pending.has(item.id)
        chk.setAttribute('aria-label', item.title)
        chk.addEventListener('click', function () { toggleItem(item) })
        li.appendChild(chk)
      }
      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      if (item.status === 'blocked') {
        var blk = el('span', 'sc-tag', t('statusBlocked'))
        blk.dataset.tone = 'danger'
        meta.appendChild(blk)
      }
      if (item.due && sc) {
        var cd = sc.countdown(item.due, zh)
        var dTag = el('span', 'sc-tag', cd.label)
        dTag.dataset.tone = cd.tone
        meta.appendChild(dTag)
      }
      if (meta.childNodes.length > 0) main.appendChild(meta)
      main.addEventListener('click', function () {
        if (sc) sc.open({ kind: 'action', id: item.id, mode: 'edit' }).catch(function (e) { setStatus(String(e), 'error') })
      })
      li.appendChild(main)
      nodes.list.appendChild(li)
    })
  }

  function submitQuick() {
    var title = nodes.quickTitle.value.trim()
    if (!title || !widget || busy) return
    busy = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', { op: 'create', record: { kind: 'action', title: title, status: 'todo' } }).then(function () {
      busy = false
      nodes.quickTitle.value = ''
      setStatus(t('saved'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      busy = false
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
    })
  }

  nodes.quickTitle.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      submitQuick()
    }
  })

  var quickSubmit = card.querySelector('[data-action="quick-submit"]')
  if (quickSubmit) quickSubmit.addEventListener('click', submitQuick)

  nodes.create.addEventListener('click', function () {
    if (sc) sc.open({ kind: 'action', mode: 'create' }).catch(function (e) { setStatus(String(e), 'error') })
  })
  nodes.views.addEventListener('click', function (event) {
    var btn = event.target instanceof Element ? event.target.closest('[data-view]') : null
    if (!btn || !btn.dataset.view) return
    currentView = btn.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === currentView)) })
    render()
  })
  nodes.retry.addEventListener('click', function () {
    card.dataset.state = 'loading'
    nodes.noteWrap.dataset.empty = 'true'
    nodes.retry.hidden = true
    if (feed) feed.refresh()
  })

  applyLabels()
  if (widget) widget.onProps(applyLabels)
  if (sc) {
    feed = sc.bindRecords({
      kind: 'action',
      onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') },
      onRecords: function (list) { records = list; card.dataset.state = 'ready'; render() },
      onError: function (msg) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (msg ? '：' + msg : ''); nodes.retry.hidden = false },
    })
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)

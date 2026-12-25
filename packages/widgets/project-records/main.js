/* 横向项目卡主脚本（D7、D36）：展示待办事项、待确认问题、交付物进度条与下一验收节点倒计时。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.pj')
  if (!card) return
  var copy = root.ProjectRecordsCopy
  var pure = root.ProjectRecords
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
      var wrap = el('div', 'pj__row-body')
      var main = el('button', 'sc-row__main'); main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      var ot = pure.openTasks(item)
      var oi = pure.openIssues(item)
      if (ot > 0) meta.appendChild(el('span', 'sc-tag', zh ? ot + ' 事项' : ot + ' tasks'))
      if (oi > 0) {
        var iTag = el('span', 'sc-tag', zh ? oi + ' 待确认' : oi + ' open')
        iTag.dataset.tone = 'warn'; meta.appendChild(iTag)
      }
      var delivs = pure.deliverablesOf(item)
      var doneD = delivs.filter(function (d) { return d.status === 'done' || d.status === 'delivered' || d.status === 'accepted' }).length
      if (delivs.length > 0) meta.appendChild(el('span', '', (zh ? '交付 ' : 'Deliv ') + doneD + '/' + delivs.length))
      var nextMs = pure.nextMilestone(item)
      if (nextMs && nextMs.title) meta.appendChild(el('span', '', nextMs.title))
      if (meta.childNodes.length > 0) main.appendChild(meta)
      main.addEventListener('click', function () { if (sc) sc.open({ kind: 'project', id: item.id, mode: 'edit' }) })
      wrap.appendChild(main)
      if (delivs.length > 0) {
        var prog = el('div', 'sc-progress'); var bar = el('span', 'sc-progress__bar')
        bar.style.transform = 'scaleX(' + Math.max(0.03, doneD / delivs.length) + ')'
        prog.appendChild(bar); wrap.appendChild(prog)
      }
      li.appendChild(wrap)
      if (nextMs && nextMs.date && sc) {
        var cd = sc.countdown(nextMs.date, zh)
        var tag = el('span', 'sc-tag', cd.label); tag.dataset.tone = cd.tone; li.appendChild(tag)
      }
      nodes.list.appendChild(li)
    })
  }
  nodes.create.addEventListener('click', function () { if (sc) sc.open({ kind: 'project', mode: 'create' }) })
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    render()
  })
  nodes.retry.addEventListener('click', function () { card.dataset.state = 'loading'; nodes.retry.hidden = true; if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({ kind: 'project', onLoading: function () { card.dataset.state = 'loading'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('loading') }, onRecords: function (l) { records = l; card.dataset.state = 'ready'; render() }, onError: function (m) { card.dataset.state = 'failed'; nodes.noteWrap.dataset.empty = 'true'; nodes.note.textContent = t('failed') + (m ? '：' + m : ''); nodes.retry.hidden = false } })
})(typeof globalThis !== 'undefined' ? globalThis : this)

/*
 * 组会记录卡主脚本（D7、D36）：聚焦最近一场组会的日期与反馈摘要，支持单步将反馈转为共享行动项
 * 或沿用上次未决问题新建下一场组会；点击条目在右侧抽屉完整编辑。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.mt')
  if (!card) return

  var copy = root.MeetingRecordsCopy
  var pure = root.MeetingRecords
  var widget = window.widget
  var sc = widget && widget.scholar

  function t(key, vars) {
    return sc ? sc.t(copy, key, vars) : key
  }

  function el(tag, cls, text) {
    return sc ? sc.el(tag, cls, text) : document.createElement(tag)
  }

  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    carry: card.querySelector('[data-action="carry"]'),
    create: card.querySelector('[data-action="create"]'),
    views: card.querySelector('[data-role="views"]'),
    hero: card.querySelector('[data-role="hero"]'),
    heroDate: card.querySelector('[data-role="hero-date"]'),
    heroLabel: card.querySelector('[data-role="hero-label"]'),
    heroTitle: card.querySelector('[data-role="hero-title"]'),
    heroSnippet: card.querySelector('[data-role="hero-snippet"]'),
    heroMeta: card.querySelector('[data-role="hero-meta"]'),
    toAction: card.querySelector('[data-action="to-action"]'),
    heroOpen: card.querySelector('[data-action="hero-open"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    status: card.querySelector('[data-role="status"]'),
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var currentView = 'active'
  var latestMeeting = null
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
    nodes.carry.textContent = zh ? '沿用准备' : 'Carry over'
    nodes.heroLabel.textContent = zh ? '最新组会' : 'Latest'
    nodes.toAction.textContent = zh ? '反馈转行动' : 'To action'
    nodes.heroOpen.textContent = zh ? '编辑详情' : 'Edit details'
    nodes.retry.textContent = t('retry')
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) {
      tab.textContent = t(tab.dataset.view)
    })
  }

  function openRecord(kind, id, mode, prefill) {
    if (!sc) return
    var args = { kind: kind, mode: mode || 'edit' }
    if (id) args.id = id
    if (prefill) args.prefill = prefill
    sc.open(args).catch(function (err) {
      setStatus(err && err.message ? err.message : String(err), 'error')
    })
  }

  function firstLine(text) {
    if (typeof text !== 'string') return ''
    var lines = text.split(/\r?\n/).map(function (s) { return s.replace(/^[-*•\d.)\s]+/, '').trim() }).filter(Boolean)
    return lines[0] || ''
  }

  function render() {
    var zh = sc ? sc.isZh() : true
    var activeRows = pure.viewRows(records, 'active')
    var trashed = pure.viewRows(records, 'trash')
    var trashTab = nodes.views.querySelector('[data-view="trash"]')
    if (trashTab) trashTab.hidden = trashed.length === 0 && currentView !== 'trash'

    var carrySource = activeRows.find(function (r) {
      return typeof r.openQuestions === 'string' && r.openQuestions.trim() !== ''
    })
    nodes.carry.hidden = !carrySource

    var rows = pure.viewRows(records, currentView)
    nodes.list.textContent = ''
    latestMeeting = null

    if (rows.length === 0) {
      nodes.hero.hidden = true
      nodes.noteWrap.dataset.empty = 'true'
      nodes.retry.hidden = true
      var emptyKey = currentView === 'archived' ? 'emptyArchived' : currentView === 'trash' ? 'emptyTrash' : 'emptyActive'
      nodes.note.textContent = t(emptyKey)
      return
    }

    nodes.noteWrap.dataset.empty = 'false'
    var listRows = rows
    if (currentView === 'active') {
      latestMeeting = rows[0]
      nodes.hero.hidden = false
      nodes.hero.dataset.id = latestMeeting.id
      var dt = pure.dateText(latestMeeting)
      nodes.heroDate.textContent = dt || (zh ? '未设日期' : 'No date')
      nodes.heroTitle.textContent = latestMeeting.title
      nodes.heroTitle.dataset.id = latestMeeting.id
      var snippet = pure.snippetOf(latestMeeting)
      nodes.heroSnippet.textContent = snippet
      nodes.heroSnippet.hidden = !snippet
      var hasOpen = typeof latestMeeting.openQuestions === 'string' && latestMeeting.openQuestions.trim() !== ''
      nodes.heroMeta.textContent = hasOpen ? (zh ? '含未决问题' : 'Has open questions') : ''
      nodes.toAction.disabled = busy
      listRows = rows.slice(1)
    } else {
      nodes.hero.hidden = true
    }

    listRows.forEach(function (item) {
      var li = el('li', 'sc-row')
      li.dataset.id = item.id
      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      var d = pure.dateText(item)
      if (d) meta.appendChild(el('span', '', d))
      var sn = pure.snippetOf(item)
      if (sn) meta.appendChild(el('span', '', sn.slice(0, 60)))
      if (meta.childNodes.length > 0) main.appendChild(meta)
      main.addEventListener('click', function () { openRecord('meeting', item.id, 'edit') })
      li.appendChild(main)
      nodes.list.appendChild(li)
    })
  }

  nodes.heroTitle.addEventListener('click', function () {
    if (latestMeeting) openRecord('meeting', latestMeeting.id, 'edit')
  })

  nodes.heroOpen.addEventListener('click', function () {
    if (latestMeeting) openRecord('meeting', latestMeeting.id, 'edit')
  })

  nodes.toAction.addEventListener('click', function () {
    if (!latestMeeting || !widget || busy) return
    var candidate = firstLine(latestMeeting.feedback) || firstLine(latestMeeting.openQuestions)
    if (!candidate) {
      openRecord('action', undefined, 'create', {
        title: latestMeeting.title,
        source: { kind: 'meeting', id: latestMeeting.id },
      })
      return
    }
    busy = true
    nodes.toAction.disabled = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'create',
      record: {
        kind: 'action',
        title: candidate.slice(0, 180),
        status: 'todo',
        source: { kind: 'meeting', id: latestMeeting.id },
      },
    }).then(function () {
      busy = false
      nodes.toAction.disabled = false
      setStatus(sc && sc.isZh() ? '已生成关联行动项' : 'Action item created', 'ok')
    }, function (err) {
      busy = false
      nodes.toAction.disabled = false
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
    })
  })

  nodes.carry.addEventListener('click', function () {
    var activeRows = pure.viewRows(records, 'active')
    var src = activeRows.find(function (r) {
      return typeof r.openQuestions === 'string' && r.openQuestions.trim() !== ''
    })
    openRecord('meeting', undefined, 'create', src ? { topics: src.openQuestions } : undefined)
  })

  nodes.create.addEventListener('click', function () { openRecord('meeting', undefined, 'create') })

  nodes.views.addEventListener('click', function (event) {
    var btn = event.target instanceof Element ? event.target.closest('[data-view]') : null
    if (!btn || !btn.dataset.view) return
    currentView = btn.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) {
      tab.setAttribute('aria-selected', String(tab.dataset.view === currentView))
    })
    render()
  })

  nodes.retry.addEventListener('click', function () {
    card.dataset.state = 'loading'
    nodes.noteWrap.dataset.empty = 'true'
    nodes.retry.hidden = true
    nodes.note.textContent = t('loading')
    if (feed) feed.refresh()
  })

  applyLabels()
  if (widget) widget.onProps(applyLabels)
  if (sc) {
    feed = sc.bindRecords({
      kind: 'meeting',
      onLoading: function () {
        card.dataset.state = 'loading'
        nodes.noteWrap.dataset.empty = 'true'
        nodes.note.textContent = t('loading')
      },
      onRecords: function (list) {
        records = list
        card.dataset.state = 'ready'
        render()
      },
      onError: function (msg) {
        card.dataset.state = 'failed'
        nodes.noteWrap.dataset.empty = 'true'
        nodes.note.textContent = t('failed') + (msg ? '：' + msg : '')
        nodes.retry.hidden = false
      },
    })
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)

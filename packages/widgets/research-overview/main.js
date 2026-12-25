/*
 * 科研总览主脚本（D7、D36）：聚合近期行动项、最近稿件截稿倒计时与组会历史。
 * 就地勾选完成行动项、底部单行回车速记行动项、点击任意条目在右侧抽屉打开详情或编辑。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.ov')
  if (!card) return

  var copy = root.OverviewCopy
  var pure = root.Overview
  var widget = window.widget
  var sc = widget && widget.scholar

  function isZh() {
    return sc ? sc.isZh() : true
  }

  function t(key) {
    if (widget && typeof widget.t === 'function') {
      var val = widget.t(key)
      if (val !== key && val !== '') return val
    }
    var entry = copy && copy[key]
    return entry ? (isZh() ? entry.zh : entry.en) : key
  }

  function el(tag, cls, text) {
    return sc ? sc.el(tag, cls, text) : Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' })
  }

  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    strip: card.querySelector('[data-role="strip"]'),
    statActions: card.querySelector('[data-role="stat-actions"]'),
    statDeadline: card.querySelector('[data-role="stat-deadline"]'),
    statMeetings: card.querySelector('[data-role="stat-meetings"]'),
    statActionsLbl: card.querySelector('[data-role="stat-actions-lbl"]'),
    statDeadlineLbl: card.querySelector('[data-role="stat-deadline-lbl"]'),
    statMeetingsLbl: card.querySelector('[data-role="stat-meetings-lbl"]'),
    actions: card.querySelector('[data-role="actions"]'),
    actionsEmpty: card.querySelector('[data-role="actions-empty"]'),
    actionsMore: card.querySelector('[data-role="actions-more"]'),
    manuscriptsSec: card.querySelector('[data-section="manuscripts"]'),
    manuscripts: card.querySelector('[data-role="manuscripts"]'),
    meetingHistory: card.querySelector('[data-role="meeting-history"]'),
    meetings: card.querySelector('[data-role="meetings"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    banner: card.querySelector('[data-role="banner"]'),
    quickForm: card.querySelector('[data-role="quick-form"]'),
    quickTitle: card.querySelector('[data-field="quick-title"]'),
    quickAdd: card.querySelector('[data-action="quick-add"]'),
    refresh: card.querySelector('[data-action="refresh"]'),
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var pending = new Set()
  var busy = false
  var feed = null

  function setStatus(message, tone) {
    nodes.banner.textContent = message || ''
    nodes.banner.hidden = !message
    nodes.banner.dataset.tone = tone || 'neutral'
    nodes.sr.textContent = message || ''
  }

  function applyLabels() {
    var props = (widget && widget.props) || {}
    var zh = isZh()
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var kicker = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = kicker
    nodes.kicker.hidden = !kicker
    nodes.refresh.textContent = t('refresh')
    nodes.quickAdd.textContent = t('quickAdd')
    nodes.actionsEmpty.textContent = t('actionsEmpty')
    nodes.statActionsLbl.textContent = zh ? '待办' : 'Open'
    nodes.statDeadlineLbl.textContent = zh ? '最近截稿' : 'Next due'
    nodes.statMeetingsLbl.textContent = zh ? '活跃组会' : 'Meetings'
    card.querySelector('[data-role="label-actions"]').textContent = t('actions')
    card.querySelector('[data-role="label-manuscripts"]').textContent = t('manuscripts')
    card.querySelector('[data-role="label-meetings"]').textContent = t('meetings')
    nodes.quickTitle.setAttribute('aria-label', t('actionTitle'))
    nodes.quickTitle.placeholder = zh ? '记一条下一步行动，回车保存…' : 'Quick action, press Enter…'
  }

  function openInDrawer(kind, id, mode) {
    if (!sc) return
    sc.open({ kind: kind, id: id, mode: mode || 'edit' }).catch(function (err) {
      setStatus(err && err.message ? err.message : String(err), 'error')
    })
  }

  function toggleActionDone(item) {
    if (!widget || pending.has(item.id)) return
    pending.add(item.id)
    setStatus(t('saving'), 'neutral')
    render()
    widget.call('widget-board:records.write', {
      op: 'update',
      id: item.id,
      expectedRevision: item.revision,
      patch: { status: 'done' },
    }).then(function () {
      pending.delete(item.id)
      setStatus(t('completed'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      pending.delete(item.id)
      setStatus(pure.fill(t('quickFailed'), { reason: err && err.message ? err.message : String(err) }), 'error')
      render()
    })
  }

  function render() {
    var zh = isZh()
    var now = Date.now()
    var acts = pure.actionRows(records, now, 6)
    var ms = pure.nextDeadline(records, now)
    var meets = pure.meetingRows(records, 4)

    nodes.strip.hidden = false
    nodes.statActions.textContent = String(acts.total)
    nodes.statMeetings.textContent = String(meets.total)
    if (ms && sc) {
      var cd = sc.countdown(ms.due, zh)
      nodes.statDeadline.textContent = cd.label
      nodes.statDeadline.dataset.tone = cd.tone
    } else {
      nodes.statDeadline.textContent = '—'
      delete nodes.statDeadline.dataset.tone
    }

    nodes.actions.textContent = ''
    nodes.actionsEmpty.hidden = acts.rows.length > 0
    acts.rows.forEach(function (item) {
      var li = el('li', 'sc-row')
      li.dataset.id = item.id
      var chk = el('button', 'sc-check')
      chk.type = 'button'
      chk.setAttribute('role', 'checkbox')
      chk.setAttribute('aria-checked', 'false')
      chk.setAttribute('aria-label', t('quickDone') + ' ' + item.title)
      chk.disabled = pending.has(item.id)
      chk.addEventListener('click', function () { toggleActionDone(item) })

      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      if (item.status === 'blocked') {
        var blk = el('span', 'sc-tag', t('blocked'))
        blk.dataset.tone = 'danger'
        meta.appendChild(blk)
      }
      if (item.due && sc) {
        var info = sc.countdown(item.due, zh)
        var tag = el('span', 'sc-tag', info.label)
        tag.dataset.tone = info.tone
        meta.appendChild(tag)
      }
      if (meta.childNodes.length > 0) main.appendChild(meta)
      main.addEventListener('click', function () { openInDrawer('action', item.id, 'edit') })

      li.appendChild(chk)
      li.appendChild(main)
      if (item.source && item.source.id) {
        var srcBtn = el('button', 'sc-btn sc-btn--ghost sc-btn--xs sc-preview-hide', t('source'))
        srcBtn.type = 'button'
        srcBtn.addEventListener('click', function () { openInDrawer(item.source.kind, item.source.id, 'view') })
        li.appendChild(srcBtn)
      }
      nodes.actions.appendChild(li)
    })

    if (acts.more > 0) {
      nodes.actionsMore.hidden = false
      nodes.actionsMore.textContent = pure.fill(t('actionsMore'), { n: acts.more })
    } else {
      nodes.actionsMore.hidden = true
    }

    nodes.manuscripts.textContent = ''
    nodes.manuscriptsSec.hidden = !ms
    if (ms) {
      var li = el('li', 'sc-row')
      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', ms.title))
      var meta = el('span', 'sc-row__meta')
      meta.appendChild(el('span', 'sc-tag', t(pure.stageKey(ms.stage))))
      if (ms.target) meta.appendChild(el('span', '', ms.target))
      main.appendChild(meta)
      main.addEventListener('click', function () { openInDrawer('manuscript', ms.id, 'edit') })
      li.appendChild(main)
      if (sc) {
        var info = sc.countdown(ms.due, zh)
        var cdTag = el('span', 'sc-tag', info.label)
        cdTag.dataset.tone = info.tone
        li.appendChild(cdTag)
      }
      nodes.manuscripts.appendChild(li)
    }

    nodes.meetings.textContent = ''
    nodes.meetingHistory.hidden = meets.rows.length === 0
    meets.rows.forEach(function (meet) {
      var li = el('li', 'sc-row')
      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', meet.title))
      var date = pure.dateText(meet)
      if (date) main.appendChild(el('span', 'sc-row__meta', date))
      main.addEventListener('click', function () { openInDrawer('meeting', meet.id, 'edit') })
      li.appendChild(main)
      nodes.meetings.appendChild(li)
    })
  }

  nodes.quickAdd.addEventListener('click', function () {
    nodes.quickTitle.focus()
  })

  nodes.refresh.addEventListener('click', function () {
    if (feed) feed.refresh()
  })

  nodes.retry.addEventListener('click', function () {
    card.dataset.state = 'loading'
    nodes.retry.hidden = true
    nodes.note.textContent = t('loading')
    if (feed) feed.refresh()
  })

  function submitQuick() {
    var title = nodes.quickTitle.value.trim()
    if (!title) {
      setStatus(t('titleRequired'), 'error')
      nodes.quickTitle.focus()
      return
    }
    if (!widget || busy) return
    busy = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'create',
      record: { kind: 'action', title: title, status: 'todo' },
    }).then(function () {
      busy = false
      nodes.quickTitle.value = ''
      setStatus(t('created'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      busy = false
      setStatus(err && err.message ? err.message : t('createFailed'), 'error')
    })
  }

  nodes.quickTitle.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      submitQuick()
    }
  })

  var quickCreate = card.querySelector('[data-action="quick-create"]')
  if (quickCreate) quickCreate.addEventListener('click', submitQuick)

  var exportIcsBtn = card.querySelector('[data-action="export-ics"]')
  if (exportIcsBtn) {
    exportIcsBtn.textContent = isZh() ? '导出日历' : 'Export .ics'
    exportIcsBtn.addEventListener('click', function () {
      if (!widget || busy) return
      var zh = isZh()
      setStatus(zh ? '正在导出日历…' : 'Exporting calendar…', 'neutral')
      widget.call('widget-board:records.export-ics', {}).then(function (res) {
        setStatus(zh ? ('已导出 ' + ((res && res.name) || 'dsh-scholar-calendar.ics')) : ('Exported ' + ((res && res.name) || 'dsh-scholar-calendar.ics')), 'ok')
      }, function (err) {
        setStatus(err && err.message ? err.message : (zh ? '导出失败' : 'Export failed'), 'error')
      })
    })
  }

  applyLabels()
  if (widget) widget.onProps(applyLabels)
  if (sc) {
    feed = sc.bindRecords({
      onLoading: function () {
        card.dataset.state = 'loading'
        nodes.note.textContent = t('loading')
      },
      onRecords: function (list) {
        records = list
        card.dataset.state = 'ready'
        render()
      },
      onError: function (msg) {
        card.dataset.state = 'failed'
        nodes.note.textContent = t('failed') + (msg ? '：' + msg : '')
        nodes.retry.hidden = false
      },
    })
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)

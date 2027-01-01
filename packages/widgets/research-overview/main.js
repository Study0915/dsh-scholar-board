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
    plan: card.querySelector('[data-action="plan"]'),
    actionsMore: card.querySelector('[data-role="actions-more"]'),
    calendar: card.querySelector('.ov__calendar'),
    week: card.querySelector('.ov__week'),
    month: card.querySelector('[data-role="month"]'),
    year: card.querySelector('[data-role="year"]'),
    progress: card.querySelector('.ov__progress'),
    progressCount: card.querySelector('[data-role="progress-count"]'),
    progressBar: card.querySelector('.sc-progress__bar'),
    filters: card.querySelector('[data-role="today-filters"]'),
    actionHeading: card.querySelector('[data-role="action-heading"]'),
    expand: card.querySelector('[data-action="expand-today"]'),
    body: card.querySelector('.ov__body'),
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
  var filter = 'all'
  var selectedDay = null
  var displayedDate = ''
  var midnightTimer
  var expanded = false
  var initialLimit = 6

  function isTask() { return document.documentElement.hasAttribute('data-task') }

  // 记录没有变更时，周历也需要在本地跨日或卡片从暂停恢复时校准。
  function watchDate(paused) {
    clearTimeout(midnightTimer)
    if (paused || !isTask()) return
    var now = new Date()
    if (card.dataset.state === 'ready' && displayedDate !== now.toDateString()) render()
    var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    midnightTimer = setTimeout(watchDate, tomorrow.getTime() - now.getTime() + 50)
  }

  function showWeek(acts, zh) {
    selectedDay = acts.selected
    var locale = zh ? 'zh-CN' : 'en-US'
    var weekday = new Intl.DateTimeFormat(locale, { weekday: zh ? 'narrow' : 'short' })
    var dateLabel = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', weekday: 'short' })
    var today = acts.days.values().next().value
    displayedDate = today.date.toDateString()
    var selected = acts.days.get(selectedDay) || today
    nodes.month.textContent = selected.date.toLocaleDateString(locale, { month: 'short' })
    nodes.year.textContent = selected.date.getFullYear()
    nodes.calendar.hidden = false
    nodes.week.setAttribute('aria-label', zh ? '未来七天的到期行动' : 'Actions due in the next seven days')
    var index = 0
    acts.days.forEach(function (day, key) {
      var button = nodes.week.children[index]
      if (!button) {
        button = el('button', 'ov__day t-pressable')
        button.type = 'button'
        button.append(el('span', 'ov__weekday'), el('span', 'ov__number'))
        nodes.week.appendChild(button)
      }
      button.dataset.date = key
      button.setAttribute('aria-current', index === 0 ? 'date' : 'false')
      button.setAttribute('aria-pressed', String(selectedDay === key))
      button.toggleAttribute('data-marked', day.items.length > 0)
      button.firstChild.textContent = index === 0 ? (zh ? '今天' : 'Today') : weekday.format(day.date)
      button.lastChild.textContent = day.date.getDate()
      button.title = dateLabel.format(day.date) + (zh ? '，' + day.items.length + ' 项到期' : ' · ' + day.items.length + ' due')
      button.setAttribute('aria-label', button.title)
      index++
    })
    var progress = acts.progress
    nodes.progress.hidden = !progress.total
    nodes.progressCount.textContent = (zh ? '已完成 ' : 'Done ') + progress.done + ' / ' + progress.total
    nodes.progress.title = zh ? '全部行动，不含已取消和归档' : 'All actions, excluding cancelled and archived items'
    nodes.progressBar.style.transform = 'scaleX(' + (progress.total ? progress.done / progress.total : 0) + ')'
  }

  function showToday(acts, zh) {
    if (nodes.filters.parentElement.parentElement !== nodes.body) {
      nodes.quickAdd.hidden = true
      nodes.quickForm.appendChild(nodes.refresh.parentElement)
      nodes.calendar.after(nodes.filters.parentElement)
    }
    showWeek(acts, zh)
    var names = {
      all: zh ? '待办' : 'Open',
      overdue: t('overdue'),
      today: t('dueToday'),
      blocked: t('blocked'),
      unscheduled: zh ? '未排期' : 'Unscheduled',
    }
    nodes.filters.hidden = false
    nodes.filters.setAttribute('aria-label', zh ? '筛选今日行动' : 'Filter today’s actions')
    nodes.filters.querySelectorAll('button').forEach(function (btn) {
      var key = btn.dataset.today
      var count = acts.counts[key]
      btn.hidden = key !== 'all' && key !== filter && !count
      btn.setAttribute('aria-pressed', String(!selectedDay && filter === key))
      btn.textContent = names[key] + ' ' + count
    })
    if (acts.total <= initialLimit) expanded = false
    nodes.actionHeading.hidden = acts.total <= initialLimit
    nodes.expand.hidden = nodes.actionHeading.hidden
    nodes.expand.setAttribute('aria-expanded', String(expanded))
    nodes.expand.textContent = expanded ? (zh ? '收起' : 'Show less') :
      (zh ? '展开其余 ' + acts.more + ' 项' : 'Show ' + acts.more + ' more')
    card.querySelector('[data-role="label-actions"]').textContent =
      zh ? '显示 ' + acts.rows.length + ' / ' + acts.total + ' 项' : 'Showing ' + acts.rows.length + ' of ' + acts.total
    if (selectedDay) nodes.actionsEmpty.textContent = zh ? '当天没有待办到期。' : 'No open actions due on this date.'
    else if (filter === 'all') nodes.actionsEmpty.textContent = zh ? '今天暂无待办，在下方记下下一步。' : 'No open actions today. Add one below.'
    else nodes.actionsEmpty.textContent = zh ? '这个分类已清空，点击「待办」查看其他事项。' : 'Nothing here. Select Open to see other items.'
    nodes.quickTitle.placeholder = zh ? '添加行动，回车保存' : 'Add an action'
  }

  function chooseFilter(section) {
    if (!isTask() || !['all', 'overdue', 'today', 'blocked', 'unscheduled'].includes(section)) return
    filter = section
    selectedDay = null
    expanded = false
    nodes.body.scrollTop = 0
    render()
  }

  nodes.filters.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-today]')
    if (button) chooseFilter(button.dataset.today)
  })
  nodes.week.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-date]')
    if (!button) return
    selectedDay = button.dataset.date === selectedDay ? null : button.dataset.date
    expanded = false
    nodes.body.scrollTop = 0
    render()
  })
  if (widget && widget.onSection) widget.onSection(chooseFilter)

  nodes.expand.addEventListener('click', function () {
    expanded = !expanded
    render()
    if (expanded) nodes.actions.children[initialLimit].querySelector('.sc-row__main').focus()
    else nodes.body.scrollTop = 0
  })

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
    nodes.refresh.querySelector('span').textContent = nodes.refresh.title = t('refresh')
    nodes.refresh.setAttribute('aria-label', nodes.refresh.title)
    exportIcsBtn.querySelector('span').textContent = exportIcsBtn.title = zh ? '导出日历' : 'Export .ics'
    exportIcsBtn.setAttribute('aria-label', exportIcsBtn.title)
    nodes.quickAdd.textContent = t('quickAdd')
    nodes.plan.querySelector('span').textContent = zh ? '记下下一步' : 'Plan your next step'
    nodes.actionsEmpty.textContent = t('actionsEmpty')
    nodes.statActionsLbl.textContent = zh ? '待办' : 'Open'
    nodes.statDeadlineLbl.textContent = zh ? '最近截稿' : 'Next due'
    nodes.statMeetingsLbl.textContent = zh ? '活跃组会' : 'Meetings'
    card.querySelector('[data-role="label-actions"]').textContent = t('actions')
    card.querySelector('[data-role="label-manuscripts"]').textContent = t('manuscripts')
    card.querySelector('[data-role="label-meetings"]').textContent = t('meetings')
    nodes.quickTitle.setAttribute('aria-label', t('actionTitle'))
    quickCreate.setAttribute('aria-label', t('create'))
    nodes.quickTitle.placeholder = zh ? '记一条下一步行动，回车保存…' : 'Quick action, press Enter…'
    if (card.dataset.state === 'ready') render()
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
      if (isTask()) {
        var note = el('button', 'sc-btn sc-btn--xs', isZh() ? '补充完成说明' : 'Add completion note')
        note.type = 'button'
        note.dataset.action = 'add-done-note'
        note.addEventListener('click', function () { openInDrawer('action', item.id, 'edit') })
        nodes.banner.appendChild(note)
      }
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
    var task = isTask()
    var acts = task ? pure.todayRows(records, now, expanded ? records.length : initialLimit, filter, selectedDay) : pure.actionRows(records, now, initialLimit)
    var ms = pure.nextDeadline(records, now)
    var meets = pure.meetingRows(records, 4)

    if (task) showToday(acts, zh)
    nodes.strip.hidden = task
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

    var oldFocus = document.activeElement
    var focusedId = nodes.actions.contains(oldFocus) ? oldFocus.closest('[data-id]').dataset.id : null
    var focusedIndex = focusedId ? Array.from(nodes.actions.children).indexOf(oldFocus.closest('[data-id]')) : -1
    nodes.actions.textContent = ''
    nodes.actionsEmpty.hidden = acts.rows.length > 0
    nodes.plan.hidden = !task || !!selectedDay || filter !== 'all' || acts.total > 0 || !!ms || meets.total > 0
    if (!nodes.plan.hidden) nodes.actionsEmpty.textContent = zh ? '今天暂无待办，也可以将组会反馈转为行动。' : 'No actions today. You can also turn meeting feedback into actions.'
    acts.rows.forEach(function (item) {
      var li = el('li', 'sc-row')
      li.dataset.id = item.id
      if (task) li.dataset.priority = acts.byId.get(item.id) || 'scheduled'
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
      if (task) main.title = item.title
      var meta = el('span', 'sc-row__meta')
      if (item.status === 'blocked') {
        var blk = el('span', 'sc-tag', t('blocked'))
        blk.dataset.tone = 'danger'
        meta.appendChild(blk)
      }
      if (task && item.status === 'doing') meta.appendChild(el('span', 'sc-tag', zh ? '进行中' : 'In progress'))
      if (task && !item.due && item.status !== 'blocked') meta.appendChild(el('span', 'sc-count', zh ? '未排期' : 'Unscheduled'))
      if (item.due && sc) {
        var deadline = task ? pure.localDeadline(item.due) : ''
        var info = sc.countdown(task ? deadline : item.due, zh)
        if (task && li.dataset.priority === 'overdue') info = { label: t('overdue') + ' · ' + deadline, tone: 'danger' }
        if (task && li.dataset.priority === 'today') info = { label: t('dueToday') + (item.due.kind === 'instant' ? ' · ' + deadline.slice(-5) : ''), tone: 'warn' }
        var tag = el('span', 'sc-tag', info.label)
        if (task && item.due.kind === 'instant') tag.title = pure.dueText(item) + ' · ' + (item.due.timeZone || 'UTC')
        tag.dataset.tone = info.tone
        meta.appendChild(tag)
      }
      if (meta.childNodes.length > 0) main.appendChild(meta)
      if (task && item.status === 'blocked' && item.blockedNote) {
        var reason = el('span', 'ov__blocker', item.blockedNote)
        reason.title = item.blockedNote
        main.appendChild(reason)
      }
      main.addEventListener('click', function () { openInDrawer('action', item.id, 'edit') })

      li.appendChild(chk)
      li.appendChild(main)
      if (item.source && item.source.id) {
        var srcBtn = el('button', 'sc-btn sc-btn--ghost sc-btn--xs sc-preview-hide', t('source'))
        if (task && item.source.kind === 'meeting') srcBtn.textContent = zh ? '来源组会' : 'Meeting'
        srcBtn.type = 'button'
        srcBtn.addEventListener('click', function () { openInDrawer(item.source.kind, item.source.id, 'view') })
        li.appendChild(srcBtn)
      }
      nodes.actions.appendChild(li)
    })

    if (focusedId) {
      var row = Array.from(nodes.actions.children).find(function (entry) { return entry.dataset.id === focusedId })
      var next = row || nodes.actions.children[Math.min(focusedIndex, acts.rows.length - 1)]
      var target = next && next.querySelector(oldFocus.classList.contains('sc-check') ? '.sc-check' : '.sc-row__main')
      if (target && !target.disabled) target.focus({ preventScroll: true })
      else if (!next) nodes.quickTitle.focus({ preventScroll: true })
    }
    if (!task && acts.more > 0) {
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
      if (task) main.title = ms.title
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
    if (task) card.querySelector('[data-role="label-meetings"]').textContent = t('meetings') + ' · ' + meets.rows.length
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

  function focusQuickTitle() { nodes.quickTitle.focus() }
  nodes.quickAdd.addEventListener('click', focusQuickTitle)
  nodes.plan.addEventListener('click', focusQuickTitle)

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
    // 新记录可能经数据推送先于写入回执到达，不能在回执里重置用户已切换的筛选。
    if (isTask() && (selectedDay || filter !== 'unscheduled')) chooseFilter('all')
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'create',
      record: { kind: 'action', title: title, status: 'todo' },
    }).then(function () {
      busy = false
      if (nodes.quickTitle.value.trim() === title) nodes.quickTitle.value = ''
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
  if (widget) {
    // 首次收到 props 时，宿主才写好了 data-task。
    widget.onProps(function () {
      applyLabels()
      watchDate(widget.paused)
    })
    widget.onPause(watchDate)
  }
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

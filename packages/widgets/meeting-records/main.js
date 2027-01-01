/* 反馈、进度与下次提纲共用会议选择。只保存已确认的记录，提纲预览与抽屉预填一致。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.mt')
  var widget = window.widget
  var sc = widget && widget.scholar
  if (!card || !sc) return
  var pure = root.MeetingRecords
  var el = sc.el
  var zh = sc.isZh()
  function t(cn, en) { return zh ? cn : en }
  function node(selector) { return card.querySelector(selector) }
  var body = node('[data-role="content"]')
  var scroll = node('.mt__body')
  var footer = node('[data-role="footer"]')
  var reviewTop = 0
  var views = node('[data-role="views"]')
  var scope = node('.mt__scope')
  var status = node('[data-role="status"]')
  var retry = node('[data-action="retry"]')
  var create = node('[data-action="create"]')
  var records = []
  var current = ''
  var page = 'record'
  var view = 'active'
  var picked = new Set()
  var feedback = new Set()
  var busy = false
  var generation = 0
  var labels = zh
    ? { todo: '待办', doing: '进行中', done: '已完成', blocked: '受阻', questions: '未决问题' }
    : { todo: 'To do', doing: 'In progress', done: 'Done', blocked: 'Blocked', questions: 'Open questions' }

  function message(text) {
    status.hidden = !text
    status.textContent = text
  }

  function failed(error) {
    message(error.message || String(error))
    retry.hidden = false
  }

  function button(text, handler, action) {
    var btn = el('button', 'sc-btn sc-preview-hide' + (action ? ' sc-btn--ink' : ' sc-btn--xs'), text)
    btn.type = 'button'
    if (action) btn.dataset.action = action
    btn.addEventListener('click', handler)
    return btn
  }

  function showActions(...controls) {
    footer.replaceChildren(...controls)
    footer.hidden = !footer.childElementCount
  }

  function changePage(next) {
    message('')
    if (page === 'review') reviewTop = scroll.scrollTop
    page = next
    node('[data-page="' + next + '"]').focus({ preventScroll: true })
    render()
  }

  function open(record) {
    sc.open({ kind: record.kind, id: record.id, mode: 'edit' }).catch(failed)
  }

  function inTask() { return document.documentElement.hasAttribute('data-task') }

  function meetingHeader(meeting, select) {
    var bar = el('div', 'mt__row')
    var edit = button(view === 'trash' ? t('查看并恢复', 'Restore') : t('编辑会议', 'Edit'), function () { open(meeting) })
    if (!inTask()) {
      bar.append(select, edit)
      return bar
    }
    bar.classList.add('mt__meeting')
    var stamp = pure.calendarOf(meeting, zh)
    if (stamp) {
      var date = el('time', 'mt__date', stamp.day)
      date.dateTime = stamp.iso
      date.setAttribute('aria-label', stamp.iso)
      bar.append(date)
    }
    var text = el('div', 'mt__heading')
    var meta = el('div', 'mt__meta')
    meta.append(el('span', '', stamp ? stamp.month + ' · ' + stamp.weekday : sc.t(root.MeetingRecordsCopy, 'dateUnknown')))
    var picker = el('label', 'mt__switch')
    picker.hidden = select.length < 2
    picker.append(t('切换组会', 'Switch meeting') + ' (' + (select.selectedIndex + 1) + '/' + select.length + ')', select)
    meta.append(picker)
    var title = el('strong', 'mt__subject', meeting.title)
    title.title = meeting.title
    text.append(meta, title)
    bar.append(text, edit)
    return bar
  }

  function recordGroup(name) {
    var group = el('section', 'mt__entry')
    group.append(el('strong', 'sc-section-title', name))
    body.append(group)
    return group
  }

  function choose(row, selection, update) {
    var label = el('label', 'mt__row')
    var box = el('input', 'sc-preview-hide')
    box.type = 'checkbox'
    box.checked = selection.has(row.id)
    box.disabled = busy
    box.addEventListener('change', function () {
      if (box.checked) selection.add(row.id)
      else selection.delete(row.id)
      update()
    })
    label.append(box, el('span', '', row.text))
    return label
  }

  function feedbackPanel(meeting, actions) {
    var lines = sc.meetingFeedback(meeting.feedback, meeting.feedbackKeys)
    var available = []
    var send = button('', async function () {
      if (busy) return
      var selected = available.filter(function (row) { return feedback.has(row.id) })
      busy = true
      card.querySelectorAll('button, select, input').forEach(function (field) { field.disabled = true })
      update()
      message(t('正在生成行动项…', 'Creating actions…'))
      try {
        for (var row of selected) {
          await widget.call('widget-board:records.write', { op: 'create', record: {
            kind: 'action', status: 'todo', title: row.text.slice(0, 180),
            source: { kind: 'meeting', id: meeting.id }, sourceEntry: row.id,
          } })
          feedback.delete(row.id)
        }
        message(t('已加入今日行动', 'Added to Today'))
      } catch (error) {
        failed(error)
      } finally {
        card.querySelectorAll('button, select, input').forEach(function (field) { field.disabled = false })
        busy = false
        render()
      }
    }, 'to-action')
    function update() {
      var n = available.filter(function (row) { return feedback.has(row.id) }).length
      send.disabled = busy || n === 0
      send.textContent = t('反馈转行动', 'Create actions') + ' (' + n + ')'
    }
    if (meeting.topics) {
      var brief = inTask() ? recordGroup(t('汇报要点', 'Brief')) : body
      brief.append(el('p', 'mt__summary', meeting.topics))
    }
    var discussion = recordGroup(t('讨论反馈', 'Feedback'))
    if (!lines.length) discussion.append(el('p', 'mt__summary', t('编辑会议，每行记一条反馈。', 'Edit this meeting and enter one comment per line.')))
    lines.forEach(function (row) {
      var linked = actions.find(function (a) { return a.sourceEntry === row.id })
      if (linked) {
        var item = el('div', 'mt__row')
        item.append(el('span', '', row.text), button(labels[linked.status] || t('已取消', 'Cancelled'), function () { open(linked) }))
        discussion.append(item)
      } else {
        available.push(row)
        discussion.append(choose(row, feedback, update))
      }
    })
    update()
    if (available.length) showActions(send)
    if (meeting.openQuestions) {
      var questions = inTask() ? recordGroup(labels.questions) : body
      questions.append(el('p', 'mt__summary', (inTask() ? '' : labels.questions + ' · ') + meeting.openQuestions))
    }
  }

  function progressPanel(groups) {
    var rows = Object.values(groups).flat()
    if (!rows.length) {
      body.append(el('p', 'sc-empty', t('还没有进度。请先将组会反馈转为行动，或记录未决问题。', 'Create actions from feedback or add open questions first.')))
      showActions(button(t('查看会议记录', 'View meeting'), function () { changePage('record') }, 'go-record'))
      return
    }
    var carry = button('', function () { changePage('outline') }, 'carry')
    var count = el('span', 'sc-count')
    count.setAttribute('aria-live', 'polite')

    function update() {
      var n = rows.filter(function (row) { return picked.has(row.id) }).length
      count.textContent = t('已选 ', 'Selected ') + n + ' / ' + rows.length
      carry.disabled = n === 0
      carry.textContent = t('准备下次提纲', 'Prepare agenda')
    }

    Object.keys(groups).forEach(function (key) {
      var group = groups[key]
      if (!group.length) return
      var heading = el('div', 'sc-section-head')
      var title = el('strong', 'sc-section-title')
      var controls = []
      var toggle = button('', function () {
        var clear = group.every(function (row) { return picked.has(row.id) })
        group.forEach(function (row, i) {
          if (clear) picked.delete(row.id)
          else picked.add(row.id)
          controls[i].checked = !clear
        })
        updateGroup()
      })
      toggle.dataset.action = 'select-group'
      toggle.dataset.group = key

      function updateGroup() {
        var n = group.filter(function (row) { return picked.has(row.id) }).length
        title.textContent = labels[key] + ' · ' + n + '/' + group.length
        toggle.textContent = n === group.length ? t('取消全选', 'Clear all') : t('全选', 'Select all')
        toggle.setAttribute('aria-label', toggle.textContent + ' · ' + labels[key])
        update()
      }

      heading.append(title, toggle)
      body.append(heading)
      group.forEach(function (row) {
        var line = el('div', 'mt__row')
        var choice = choose(row, picked, updateGroup)
        controls.push(choice.querySelector('input'))
        line.append(choice)
        if (row.action) line.append(button(t('更新', 'Edit'), function () { open(row.action) }))
        body.append(line)
      })
      updateGroup()
    })
    showActions(count, carry)
  }

  function outlinePanel(meeting, groups) {
    var agenda = pure.agendaOf(meeting, groups, picked, labels)
    function adjust() { changePage('review') }
    if (!agenda.count) {
      body.append(el('p', 'sc-empty', t('尚未选择汇报内容。到进度回顾勾选行动和未决问题，再来预览提纲。', 'Select actions and open questions in Progress to preview your agenda.')))
      showActions(button(t('去勾选进度', 'Select updates'), adjust, 'adjust'))
      return
    }
    var draft = agenda.prefill
    var prefix = t('组会提纲 · ', 'Agenda · ')
    draft.title = (meeting.title.startsWith(prefix) ? '' : prefix) + meeting.title.slice(0, 140)
    var preview = el('p', 'mt__preview', draft.topics)
    preview.dataset.role = 'agenda-preview'
    body.append(
      el('strong', 'sc-section-title', t('提纲预览', 'Agenda preview') + ' · ' + agenda.count),
      preview,
      el('p', 'sc-count', t('带入后可继续编辑，保存时才会新增组会。', 'Edit the draft before saving it as a new meeting.'))
    )
    var back = button(t('返回调整', 'Adjust'), adjust)
    back.dataset.action = 'adjust'
    if (draft.related.length > sc.relatedLimit) {
      body.prepend(el('p', 'sc-status', t(
        '每次最多带入 ' + (sc.relatedLimit - 1) + ' 个关联行动。请返回调整选择。',
        'Select up to ' + (sc.relatedLimit - 1) + ' linked actions per agenda. Adjust your selection.'
      )))
      showActions(back)
      return
    }
    var carry = button(t('带入新提纲', 'Draft agenda'), function () {
      sc.open({ kind: 'meeting', mode: 'create', prefill: draft }).catch(failed)
    }, 'carry')
    showActions(back, carry)
  }

  async function render() {
    var run = ++generation
    var switched = body.dataset.panel !== page
    var previousTop = switched ? (page === 'review' ? reviewTop : 0) : scroll.scrollTop
    body.dataset.panel = page
    if (switched) scroll.scrollTop = 0
    showActions()
    var meetings = pure.viewRows(records, view)
    var meeting = meetings.find(function (row) { return row.id === current }) || meetings[0]
    if (current !== (meeting ? meeting.id : '')) {
      previousTop = reviewTop = 0
      scroll.scrollTop = 0
      current = meeting ? meeting.id : ''
      picked.clear()
      feedback.clear()
    }
    card.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(page === btn.dataset.page))
      btn.disabled = busy || view === 'trash'
    })
    card.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(view === btn.dataset.view))
      btn.disabled = busy
    })
    scope.value = view
    scope.disabled = busy
    if (!meeting) {
      var empty = el('div', 'sc-empty mt__empty')
      if (inTask() && view === 'active') {
        empty.append(
          node('[data-role="empty-calendar"]').content.cloneNode(true),
          el('strong', '', t('记录第一次组会', 'Your first meeting')),
          el('span', '', t('新建组会，记录要点和反馈，再勾选需要跟进的行动。', 'Create a meeting, capture feedback, then select what to follow up on.'))
        )
      } else {
        empty.textContent = sc.t(root.MeetingRecordsCopy, view === 'active' ? 'emptyActive' : view === 'trash' ? 'emptyTrash' : 'emptyArchived')
      }
      body.replaceChildren(empty)
      return
    }
    var select = el('select', 'mt__picker')
    select.setAttribute('aria-label', t('选择组会', 'Select meeting'))
    select.disabled = busy
    meetings.forEach(function (row) {
      var option = el('option', '', [pure.dateText(row), row.title].filter(Boolean).join(' · '))
      option.value = row.id
      select.append(option)
    })
    select.value = current
    select.addEventListener('change', function () {
      reviewTop = 0
      scroll.scrollTop = 0
      current = select.value
      picked.clear()
      feedback.clear()
      message('')
      render()
    })
    var activePicker = document.activeElement === body.querySelector('.mt__picker')
    var bar = meetingHeader(meeting, select)
    if (view === 'trash') {
      body.replaceChildren(bar)
      if (activePicker) select.focus({ preventScroll: true })
      return
    }
    try {
      var preview = widget.size && widget.size.placement === 'preview'
      var actions = preview ? [] : await sc.readAll({ kind: 'action', includeArchived: true, source: { kind: 'meeting', id: current } })
      if (run !== generation) return
      activePicker = document.activeElement === body.querySelector('.mt__picker')
      body.replaceChildren(bar)
      if (page === 'record') feedbackPanel(meeting, actions)
      else {
        var groups = pure.reviewRows(actions, sc.meetingFeedback(meeting.openQuestions))
        if (page === 'review') progressPanel(groups)
        else outlinePanel(meeting, groups)
      }
      if (activePicker) select.focus({ preventScroll: true })
      scroll.scrollTop = previousTop
    } catch (error) {
      if (run === generation) { body.replaceChildren(bar); failed(error) }
    }
  }

  function toolbarLabel(control, name, compact) {
    control.setAttribute('aria-label', name)
    control.replaceChildren(el('span', 'mt__long', name), el('span', 'mt__short', compact))
  }

  function labelsOf() {
    node('[data-field="title"]').textContent = (widget.props || {}).title || sc.t(root.MeetingRecordsCopy, 'title')
    node('[data-field="kicker"]').textContent = (widget.props || {}).kicker || ''
    toolbarLabel(create, '+ ' + t('新建组会', 'New meeting'), '+ ' + t('新建', 'New'))
    retry.textContent = t('重试', 'Retry')
    card.querySelectorAll('[data-page]').forEach(function (btn, i) {
      var title = (zh ? ['会议记录', '进度回顾', '下次提纲'] : ['Meetings', 'Progress', 'Next agenda'])[i]
      toolbarLabel(btn, title, (zh ? ['记录', '回顾', '提纲'] : ['Notes', 'Review', 'Agenda'])[i])
    })
    scope.setAttribute('aria-label', t('筛选组会', 'Filter meetings'))
    scope.replaceChildren()
    views.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.textContent = sc.t(root.MeetingRecordsCopy, btn.dataset.view)
      scope.add(new Option(btn.textContent, btn.dataset.view, false, view === btn.dataset.view))
    })
  }
  labelsOf()
  widget.onProps(labelsOf)
  // 历史视图由运行时按需读取，紧凑选择器也经同一个视图按钮切换。
  scope.addEventListener('change', function () { node('[data-view="' + scope.value + '"]').click() })
  create.addEventListener('click', function () { sc.open({ kind: 'meeting', mode: 'create' }).catch(failed) })
  card.querySelectorAll('[data-page],[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      message('')
      if (btn.dataset.view) {
        view = btn.dataset.view
        if (view === 'trash') page = 'record'
      } else return changePage(btn.dataset.page)
      render()
    })
  })
  retry.addEventListener('click', function () { retry.hidden = true; message(''); feed.refresh() })
  var feed = sc.bindRecords({
    kind: 'meeting', views: views,
    onRecords: function (rows) {
      if (current && view === 'active' && !busy && !feedback.size && page === 'record') {
        var latest = pure.viewRows(rows, view)[0]
        if (latest && !records.some(function (old) { return old.id === latest.id })) {
          current = ''
          page = 'record'
          message('')
        }
      }
      records = rows
      card.dataset.state = 'ready'
      render()
    },
    onError: failed,
  })
  if (typeof widget.onSection === 'function') widget.onSection(function (section) {
    if (busy || !['record', 'review', 'outline'].includes(section)) return
    if (view !== 'active') node('[data-view="active"]').click()
    changePage(section)
  })
})(typeof globalThis !== 'undefined' ? globalThis : this)

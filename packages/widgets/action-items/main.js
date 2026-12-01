/*
 * 行动项卡的主脚本：列表、范围与筛选、搜索、详情打开关闭与事件接线（D36）。
 *
 * 列表来自数据源 `widget-board:records`，任一记录变化时宿主重推；搜索、归档与回收站视图走
 * `records.read`。详情与保存面板在 editor.js：输入防抖后存草稿，保存走 `records.write` 并带
 * expectedRevision；失败保留输入，冲突给出载入最新或继续编辑。
 *
 * 判定在 action-model.js，文案在 copy.js，画面零件在 view.js；这一份只管列表与接线。
 */
;(function (root) {
  'use strict'

  var copy = root.ActionItemsCopy
  var view = root.ActionItemsView
  var pure = root.ActionItems

  /* 没有 DOM 的环境（单元测试）只载入判定那一份。 */
  if (typeof document === 'undefined') return

  var card = document.querySelector('.at')
  if (card === null) return

  var widget = window.widget
  var READ = 'widget-board:records.read'
  var LOAD_TIMEOUT = pure.LOAD_TIMEOUT

  function isZh() {
    if (widget !== undefined && typeof widget.lang === 'string' && widget.lang !== '') {
      return widget.lang.toLowerCase().indexOf('zh') === 0
    }
    return true
  }

  function t(key) {
    if (widget !== undefined && typeof widget.t === 'function') {
      var value = widget.t(key)
      if (value !== key && value !== '') return value
    }
    var entry = copy[key]
    if (entry === undefined) return key
    return isZh() ? entry.zh : entry.en
  }

  function put(node, value) {
    if (node !== null && node !== undefined) node.textContent = value === null || value === undefined ? '' : String(value)
  }

  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    count: card.querySelector('[data-field="count"]'),
    search: card.querySelector('[data-role="search"]'),
    filters: card.querySelector('[data-role="filters"]'),
    chips: card.querySelectorAll('.at__chip'),
    banner: card.querySelector('[data-role="banner"]'),
    list: card.querySelector('[data-role="list"]'),
    note: card.querySelector('[data-role="note"]'),
    noteWrap: card.querySelector('.at__note-wrap'),
    retry: card.querySelector('[data-action="retry"]'),
    newButton: card.querySelector('[data-action="new"]'),
    browse: card.querySelector('[data-action="browse"]'),
    toolbar: card.querySelector('.at__toolbar'),
    expand: card.querySelector('[data-action="expand"]'),
    tabs: card.querySelectorAll('.at__tab'),
    detail: card.querySelector('[data-role="detail"]'),
    detailState: card.querySelector('[data-role="detail-state"]'),
    detailHint: card.querySelector('[data-role="detail-hint"]'),
    source: card.querySelector('[data-role="source"]'),
    assign: card.querySelector('[data-role="assign"]'),
    blockedField: card.querySelector('[data-role="blocked-field"]'),
    doneField: card.querySelector('[data-role="done-field"]'),
    materials: card.querySelector('[data-role="materials"]'),
    materialError: card.querySelector('[data-role="material-error"]'),
    titleInput: card.querySelector('[data-field="title-input"]'),
    dueInput: card.querySelector('[data-field="due-input"]'),
    blocked: card.querySelector('[data-field="blocked"]'),
    done: card.querySelector('[data-field="done"]'),
    materialUrl: card.querySelector('[data-field="material-url"]'),
    materialTitle: card.querySelector('[data-field="material-title"]'),
    archiveAction: card.querySelector('[data-action="archive"]'),
    restoreAction: card.querySelector('[data-action="restore"]'),
    trashAction: card.querySelector('[data-action="trash"]'),
    saveButton: card.querySelector('[data-action="save"]'),
    confirm: card.querySelector('[data-role="confirm"]'),
    confirmText: card.querySelector('[data-role="confirm-text"]'),
    conflict: card.querySelector('[data-role="conflict"]'),
    conflictText: card.querySelector('[data-role="conflict-text"]'),
    sr: card.querySelector('[data-role="sr"]')
  }
  if (nodes.detailState !== null) nodes.detailState.setAttribute('role', 'status')
  var labels = {
    title: card.querySelector('[data-role="label-title"]'),
    status: card.querySelector('[data-role="label-status"]'),
    due: card.querySelector('[data-role="label-due"]'),
    assign: card.querySelector('[data-role="label-assign"]'),
    blocked: card.querySelector('[data-role="label-blocked"]'),
    done: card.querySelector('[data-role="label-done"]'),
    materials: card.querySelector('[data-role="label-materials"]')
  }

  var live = widget !== undefined && typeof widget.call === 'function'
  var initialState = widget === undefined ? undefined : widget.state
  var saved = initialState !== null && typeof initialState === 'object' ? initialState : {}
  var ui = {
    view: saved.view === 'done' || saved.view === 'archived' || saved.view === 'trash' ? saved.view : 'active',
    filter: saved.filter === 'overdue' || saved.filter === 'nodue' || saved.filter === 'blocked' ? saved.filter : 'all',
    search: '',
    browsing: false,
    openId: typeof saved.openId === 'string' ? saved.openId : null,
    draftIds: saved.draftIds !== null && typeof saved.draftIds === 'object' ? Object.assign({}, saved.draftIds) : {}
  }
  // 沙箱先执行卡片脚本，宿主握手后才送来已有状态。只在首次握手补齐草稿索引。
  if (initialState === undefined && widget !== undefined && typeof widget.onState === 'function') {
    var stopInitialState = widget.onState(function (state) {
      stopInitialState()
      if (state !== null && typeof state === 'object' && state.draftIds !== null && typeof state.draftIds === 'object') {
        ui.draftIds = Object.assign({}, state.draftIds, ui.draftIds)
      }
    })
  }
  var app = {
    rows: [],
    quota: null,
    total: 0,
    truncated: false,
    baseline: null,
    pendingLatest: null,
    draftId: null,
    materials: [],
    assignment: {},
    dirty: false,
    saving: false,
    editing: false,
    status: 'todo',
    lastData: null,
    restoreOpen: ui.openId !== null,
    triggerId: null
  }
  var loadTimer = null
  var requestId = 0
  var pendingStatuses = new Set()

  function persist(patch) {
    if (widget !== undefined && typeof widget.setState === 'function') widget.setState(patch)
  }

  function setStatus(message, tone) {
    if (nodes.detailState === null) return
    put(nodes.detailState, message)
    nodes.detailState.dataset.tone = tone || 'neutral'
    put(nodes.sr, message)
  }

  function setBanner(message, tone) {
    if (nodes.banner === null) return
    put(nodes.banner, message)
    nodes.banner.hidden = message === ''
    nodes.banner.dataset.tone = tone || 'neutral'
  }

  function applyLabels() {
    var props = widget !== undefined && widget.props !== null && typeof widget.props === 'object' ? widget.props : {}
    var title = typeof props.title === 'string' && props.title.trim() !== '' ? props.title.trim() : t('title')
    var kicker = typeof props.kicker === 'string' ? props.kicker.trim() : t('kicker')
    put(nodes.title, title)
    put(nodes.kicker, kicker)
    if (nodes.kicker !== null) nodes.kicker.hidden = kicker === ''
    if (nodes.list !== null) nodes.list.setAttribute('aria-label', title)
    put(nodes.newButton, t('new'))
    put(nodes.expand, t('expand'))
    put(card.querySelector('[data-action="back"]'), t('back'))
    nodes.search.setAttribute('placeholder', t('search'))
    nodes.search.setAttribute('aria-label', t('search'))
    for (var at = 0; at < nodes.tabs.length; at += 1) put(nodes.tabs[at], t(nodes.tabs[at].getAttribute('data-view')))
    put(nodes.chips[0], t('filterAll'))
    put(nodes.chips[1], t('filterOverdue'))
    put(nodes.chips[2], t('filterNoDue'))
    put(nodes.chips[3], t('filterBlocked'))
    put(nodes.retry, t('retry'))
    put(labels.title, t('fieldTitle'))
    put(labels.status, t('statusLabel'))
    put(labels.due, t('due'))
    put(labels.assign, t('assign'))
    put(labels.blocked, t('blockedNote'))
    put(labels.done, t('doneNote'))
    put(labels.materials, t('material'))
    put(card.querySelector('[data-action="close"]'), t('close'))
    put(card.querySelector('[data-action="add-material"]'), t('addMaterial'))
    put(nodes.saveButton, t('save'))
    put(nodes.archiveAction, t('archive'))
    put(nodes.restoreAction, t('restore'))
    put(nodes.trashAction, t('trashAction'))
    nodes.materialUrl.setAttribute('placeholder', t('materialUrl'))
    nodes.materialTitle.setAttribute('placeholder', t('materialTitle'))
    put(nodes.confirm.querySelector('[data-action="confirm-keep"]'), t('keepEditing'))
    put(nodes.confirm.querySelector('[data-action="confirm-close"]'), t('closeKeepDraft'))
    put(nodes.conflict.querySelector('[data-action="conflict-keep"]'), t('keepEditing'))
    put(nodes.conflict.querySelector('[data-action="conflict-reload"]'), t('loadLatest'))
    var statuses = card.querySelectorAll('.at__status')
    for (var index = 0; index < statuses.length; index += 1) {
      var key = statuses[index].getAttribute('data-status')
      put(statuses[index], t(view.statusKey(key)))
    }
  }

  function countLine(rows) {
    if (nodes.count === null) return
    var line = rows.length === 0 ? '' : (isZh() ? String(rows.length) + ' 条' : String(rows.length))
    if (app.quota !== null && app.quota.warning === true && app.quota.countLimit > 0) {
      var percent = Math.min(100, Math.round((app.quota.count / app.quota.countLimit) * 100))
      var bytesPercent = app.quota.bytesLimit > 0 ? Math.round((app.quota.bytes / app.quota.bytesLimit) * 100) : 0
      var used = Math.max(percent, bytesPercent)
      line += ' · ' + String(used) + '%'
      nodes.count.title = pure.fill(t('quotaWarning'), { percent: used })
    } else {
      nodes.count.title = ''
    }
    put(nodes.count, line)
  }

  function setNote(message, options) {
    if (nodes.note === null) return
    put(nodes.note, message)
    nodes.note.hidden = message === ''
    if (nodes.retry !== null) nodes.retry.hidden = !(options !== undefined && options.retry === true)
  }

  function setTabs() {
    nodes.toolbar.hidden = !ui.browsing
    nodes.browse.setAttribute('aria-expanded', String(ui.browsing))
    put(nodes.browse, t(ui.browsing ? 'hideBrowse' : 'browse'))
    for (var at = 0; at < nodes.tabs.length; at += 1) {
      var button = nodes.tabs[at]
      var selected = button.getAttribute('data-view') === ui.view
      button.setAttribute('aria-selected', selected ? 'true' : 'false')
      button.dataset.active = selected ? 'true' : 'false'
    }
    if (nodes.filters !== null) nodes.filters.hidden = ui.view !== 'active'
    for (var index = 0; index < nodes.chips.length; index += 1) {
      nodes.chips[index].dataset.active = nodes.chips[index].getAttribute('data-filter') === ui.filter ? 'true' : 'false'
    }
  }

  function currentView() { return ui.browsing ? ui.view : 'active' }
  function currentFilter() { return ui.browsing ? ui.filter : 'all' }

  function renderData(data) {
    var records = data !== null && typeof data === 'object' && Array.isArray(data.records) ? data.records : []
    app.quota = data !== null && typeof data === 'object' && data.quota !== null && typeof data.quota === 'object' ? data.quota : null
    app.total = data !== null && typeof data === 'object' && typeof data.total === 'number' ? data.total : records.length
    app.truncated = data !== null && typeof data === 'object' && data.truncated === true
    var text = { t: t, fill: pure.fill, now: Date.now(), pending: pendingStatuses }
    var selectedView = currentView()
    var visible = pure.viewRows(records, selectedView, currentFilter(), text.now)
    app.rows = ui.browsing ? visible : visible.slice(0, 3)
    var rows = []
    for (var index = 0; index < app.rows.length; index += 1) rows.push(view.rowOf(app.rows[index], text))
    if (nodes.list !== null) {
      var focused = document.activeElement
      var focusedRow = focused?.closest('.at__row')
      var scrollTop = nodes.list.scrollTop
      nodes.list.replaceChildren.apply(nodes.list, rows)
      nodes.list.hidden = app.editing || rows.length === 0
      if (!nodes.list.hidden) {
        nodes.list.scrollTop = scrollTop
        var next = rows.find(function (row) { return row.dataset.id === focusedRow?.dataset.id })
        if (next !== undefined) next.querySelector(focused.classList.contains('at__quick') ? '.at__quick' : '.at__open')?.focus({ preventScroll: true })
        else if (focusedRow) nodes.newButton.focus({ preventScroll: true })
      }
    }
    countLine(visible)
    if (rows.length === 0) {
      setNote(ui.browsing && (ui.search !== '' || currentFilter() !== 'all') ? t('emptySearch') : selectedView === 'done' ? t('emptyDone') : selectedView === 'archived' ? t('emptyArchived') : selectedView === 'trash' ? t('emptyTrash') : t('emptyActive'))
    } else if (ui.browsing && app.truncated) {
      setNote(pure.fill(t('truncated'), { n: app.rows.length, total: app.total }))
    } else {
      setNote('')
    }
    card.dataset.state = 'ready'
    restoreOpenOnce()
  }

  function refreshList(force) {
    if (!live) {
      renderSample()
      return
    }
    var current = ++requestId
    var selectedView = currentView()
    var search = ui.browsing ? ui.search : ''
    if (!force && search === '' && app.lastData !== null && (selectedView === 'active' || selectedView === 'done')) {
      renderData(app.lastData)
      return
    }
    var query = { kind: 'action' }
    if (search !== '') query.search = search
    if (selectedView === 'archived') query.includeArchived = true
    if (selectedView === 'trash') query.includeTrashed = true
    widget.call(READ, query).then(function (data) {
      if (current !== requestId) return
      renderData(data)
    }, function (error) {
      if (current !== requestId) return
      card.dataset.state = 'failed'
      setNote(t('failed') + '：' + messageOf(error), { retry: true })
    })
  }

  function messageOf(error) {
    return error !== null && error !== undefined && typeof error.message === 'string' && error.message !== '' ? error.message : String(error)
  }

  function restoreOpenOnce() {
    if (!app.restoreOpen || ui.openId === null) return
    app.restoreOpen = false
    var wanted = ui.openId
    for (var at = 0; at < app.rows.length; at += 1) {
      if (app.rows[at].id === wanted) {
        editor.openRecord(app.rows[at])
        return
      }
    }
    widget.call(READ, { ids: [wanted], includeArchived: true, includeTrashed: true }).then(function (result) {
      var record = result !== null && typeof result === 'object' && Array.isArray(result.records) ? result.records[0] : null
      if (record !== null && typeof record === 'object') editor.openRecord(record)
    }, function () {})
  }

  var editor = root.createActionEditor({
    card: card,
    widget: widget,
    live: live,
    nodes: nodes,
    ui: ui,
    app: app,
    t: t,
    pure: pure,
    view: view,
    setStatus: setStatus,
    setBanner: setBanner,
    persist: persist,
    refreshList: refreshList
  })

  function renderSample() {
    applyLabels()
    var rows = view.sampleRows()
    app.rows = rows
    var text = { t: t, fill: pure.fill, now: Date.now() }
    var rendered = []
    for (var at = 0; at < rows.length; at += 1) rendered.push(view.rowOf(rows[at], text))
    if (nodes.list !== null) {
      nodes.list.replaceChildren.apply(nodes.list, rendered)
      nodes.list.hidden = false
    }
    setNote('')
    put(nodes.count, isZh() ? '4 条' : '4')
    card.dataset.state = 'ready'
    nodes.newButton.disabled = true
    nodes.search.disabled = true
    nodes.browse.disabled = true
    nodes.list.querySelectorAll('button').forEach(function (button) { button.disabled = true })
  }

  nodes.browse.addEventListener('click', function () {
    ui.browsing = !ui.browsing
    setTabs()
    refreshList()
    if (ui.browsing) nodes.toolbar.querySelector('[aria-selected="true"]')?.focus()
  })
  nodes.search.addEventListener('input', function () {
    ui.search = nodes.search.value.trim()
    refreshList()
  })
  for (var tabAt = 0; tabAt < nodes.tabs.length; tabAt += 1) {
    nodes.tabs[tabAt].addEventListener('click', function (event) {
      var wanted = event.currentTarget.getAttribute('data-view')
      if (wanted === ui.view) return
      ui.view = wanted
      persist({ view: wanted })
      setTabs()
      setNote(t('loading'))
      card.dataset.state = 'loading'
      refreshList()
    })
  }
  for (var chipAt = 0; chipAt < nodes.chips.length; chipAt += 1) {
    nodes.chips[chipAt].addEventListener('click', function (event) {
      var wanted = event.currentTarget.getAttribute('data-filter')
      if (wanted === ui.filter) return
      ui.filter = wanted
      persist({ filter: wanted })
      setTabs()
      refreshList()
    })
  }
  nodes.newButton.addEventListener('click', function () {
    app.triggerId = null
    editor.openNew(true)
  })
  nodes.expand.addEventListener('click', function () {
    delete card.dataset.quickEntry
    card.querySelector('[data-field="due-input"]').focus()
  })
  nodes.titleInput.addEventListener('keydown', function (event) {
    if (card.dataset.quickEntry !== 'true' || event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    editor.save()
  })
  nodes.retry.addEventListener('click', function () {
    app.lastData = null
    refreshList()
  })
  if (nodes.list !== null) {
    nodes.list.addEventListener('click', function (event) {
      var target = event.target
      if (!(target instanceof Element)) return
      var quick = target.closest('.at__quick')
      if (quick !== null) {
        var quickRow = quick.closest('.at__row')
        var quickId = quickRow === null ? null : quickRow.getAttribute('data-id')
        for (var at = 0; at < app.rows.length; at += 1) {
          if (app.rows[at].id === quickId) {
            var record = app.rows[at]
            if (pendingStatuses.has(record.id)) return
            var status = quick.getAttribute('data-quick')
            var hadFocus = document.activeElement === quick
            pendingStatuses.add(record.id)
            quick.disabled = true
            quick.textContent = t('saving')
            setBanner(t('saving'))
            widget.updateActionStatus(record, status).then(function (result) {
              pendingStatuses.delete(record.id)
              if (app.lastData !== null) {
                app.lastData = { ...app.lastData, records: app.lastData.records.map(function (item) {
                  return item.id === record.id && item.revision < result.record.revision ? result.record : item
                }) }
              }
              setBanner(t('saved'), 'ok')
              refreshList()
              if (hadFocus && document.activeElement === document.body) nodes.newButton.focus()
            }, function (error) {
              pendingStatuses.delete(record.id)
              setBanner(pure.fill(t('quickFailed'), { reason: messageOf(error) }), 'error')
              if (quick.isConnected) {
                quick.disabled = false
                quick.textContent = t(status === 'done' ? 'quickDone' : 'quickReopen')
              }
              refreshList(true)
            })
            return
          }
        }
        return
      }
      var open = target.closest('.at__open')
      if (open === null) return
      var row = open.closest('.at__row')
      if (row === null) return
      var id = row.getAttribute('data-id')
      for (var index = 0; index < app.rows.length; index += 1) {
        if (app.rows[index].id === id) {
          app.triggerId = id
          editor.openRecord(app.rows[index])
          return
        }
      }
    })
  }
  card.querySelector('[data-action="back"]').addEventListener('click', function () { editor.closeDetail(false) })
  card.querySelector('[data-action="close"]').addEventListener('click', function () { editor.closeDetail(false) })
  nodes.saveButton.addEventListener('click', function () { editor.save() })
  nodes.archiveAction.addEventListener('click', function () { editor.lifeOp('archive') })
  nodes.restoreAction.addEventListener('click', function () { editor.lifeOp('restore') })
  nodes.trashAction.addEventListener('click', function () { editor.lifeOp('trash') })
  card.querySelector('[data-action="add-material"]').addEventListener('click', function () { editor.addMaterial() })
  if (nodes.materials !== null) {
    nodes.materials.addEventListener('click', function (event) {
      var target = event.target
      if (!(target instanceof Element)) return
      var open = target.closest('.at__material-open')
      if (open !== null && typeof open.dataset.url === 'string' && live && typeof widget.open === 'function') {
        widget.open(open.dataset.url)
        return
      }
      var remove = target.closest('.at__material-remove')
      if (remove !== null) editor.removeMaterial(remove.getAttribute('data-material'))
    })
  }
  var statusButtons = card.querySelectorAll('.at__status')
  for (var statusAt = 0; statusAt < statusButtons.length; statusAt += 1) {
    statusButtons[statusAt].addEventListener('click', function (event) {
      editor.setStatus(event.currentTarget.getAttribute('data-status'))
    })
  }
  nodes.confirm.querySelector('[data-action="confirm-keep"]').addEventListener('click', function () { nodes.confirm.close() })
  nodes.confirm.querySelector('[data-action="confirm-close"]').addEventListener('click', function () {
    nodes.confirm.close()
    editor.closeDetail(true)
  })
  nodes.conflict.querySelector('[data-action="conflict-keep"]').addEventListener('click', function () { nodes.conflict.close() })
  nodes.conflict.querySelector('[data-action="conflict-reload"]').addEventListener('click', function () {
    nodes.conflict.close()
    editor.reloadLatest()
  })
  var inputs = [nodes.titleInput, nodes.dueInput, nodes.blocked, nodes.done]
  for (var inputAt = 0; inputAt < inputs.length; inputAt += 1) inputs[inputAt].addEventListener('input', function () { editor.onInput() })

  function consider(size) {
    if (size === null || size === undefined) return
    if (size.placement === 'preview') renderSample()
  }

  applyLabels()
  setTabs()
  nodes.detail.hidden = true
  if (!live) {
    renderSample()
    return
  }
  if (widget.size !== null && widget.size !== undefined && widget.size.placement === 'preview') {
    renderSample()
  } else {
    if (typeof widget.onSize === 'function') widget.onSize(consider)
    if (typeof widget.onProps === 'function') {
      widget.onProps(function () {
        applyLabels()
        setTabs()
      })
    }
    var initial = widget.data
    if (initial !== null && initial !== undefined) {
      app.lastData = initial
      renderData(initial)
    } else {
      setNote(t('loading'))
      loadTimer = window.setTimeout(function () {
        if (app.lastData === null) {
          card.dataset.state = 'failed'
          setNote(t('failed'), { retry: true })
        }
      }, LOAD_TIMEOUT)
    }
    if (typeof widget.onData === 'function') {
      widget.onData(function (data) {
        if (loadTimer !== null) { window.clearTimeout(loadTimer); loadTimer = null }
        app.lastData = data
        refreshList()
      })
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)

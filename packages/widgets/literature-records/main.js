/*
 * 文献阅读卡主脚本（D7、D36）：顶部单行速记/识别收录、阅读阶段筛选、当前阅读焦点与极简列表。
 * 点击任意文献或「新建」在右侧抽屉打开完整编辑；「开始阅读」单步将待读转为在读。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.lit')
  if (!card) return

  var copy = root.LiteratureRecordsCopy
  var pure = root.LiteratureRecords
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
    count: card.querySelector('[data-role="count"]'),
    create: card.querySelector('[data-action="create"]'),
    quickForm: card.querySelector('[data-role="quick-form"]'),
    quickInput: card.querySelector('[data-field="quick-input"]'),
    filters: card.querySelector('[data-role="filters"]'),
    hero: card.querySelector('[data-role="hero"]'),
    heroStage: card.querySelector('[data-role="hero-stage"]'),
    heroLoc: card.querySelector('[data-role="hero-loc"]'),
    heroTitle: card.querySelector('[data-role="hero-title"]'),
    heroMeta: card.querySelector('[data-role="hero-meta"]'),
    heroId: card.querySelector('[data-role="hero-id"]'),
    heroStart: card.querySelector('[data-action="hero-start"]'),
    heroOpen: card.querySelector('[data-action="hero-open"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    status: card.querySelector('[data-role="status"]'),
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var filter = 'all'
  var heroRecord = null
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
    nodes.heroStart.textContent = zh ? '开始阅读' : 'Start reading'
    nodes.heroOpen.textContent = zh ? '编辑详情' : 'Edit details'
    nodes.quickInput.placeholder = zh ? '标题、DOI 或 arXiv ID，回车收录…' : 'Title, DOI, or arXiv ID, Enter…'
    nodes.quickInput.setAttribute('aria-label', zh ? '快速收录文献' : 'Quick add paper')
    var map = {
      all: zh ? '全部' : 'All',
      reading: t('stageReading'),
      queued: t('stageQueued'),
      understood: t('stageUnderstood'),
      archived: t('archived'),
      trash: t('trash'),
    }
    nodes.filters.querySelectorAll('[data-filter]').forEach(function (tab) {
      tab.textContent = map[tab.dataset.filter] || tab.dataset.filter
    })
  }

  function openRecord(id, mode, prefill) {
    if (!sc) return
    var args = { kind: 'literature', mode: mode || 'edit' }
    if (id) args.id = id
    if (prefill) args.prefill = prefill
    sc.open(args).catch(function (err) {
      setStatus(err && err.message ? err.message : String(err), 'error')
    })
  }

  function latestReadingEntry(record) {
    var entries = pure.readingOf(record)
    return entries.reduce(function (latest, entry) {
      return latest === null || entry.date >= latest.date ? entry : latest
    }, null)
  }

  function stageTone(stage) {
    if (stage === 'understood') return 'ok'
    if (stage === 'reading') return 'warn'
    return ''
  }

  function renderHero(item) {
    var zh = sc ? sc.isZh() : true
    heroRecord = item
    nodes.hero.hidden = false
    nodes.hero.dataset.id = item.id
    var stage = pure.stageOf(item)
    nodes.heroStage.textContent = stage === 'reading' ? (zh ? '继续阅读' : 'Continue reading') : (zh ? '下一篇待读' : 'Up next')
    nodes.heroStage.dataset.tone = stage === 'reading' ? 'warn' : ''
    var latest = latestReadingEntry(item)
    nodes.heroLoc.textContent = (latest && latest.location) || (zh ? '尚未记录阅读位置' : 'No position yet')
    nodes.heroTitle.textContent = item.title
    nodes.heroTitle.dataset.id = item.id
    var meta = pure.snippetOf(item) || pure.metaOf(item)
    nodes.heroMeta.textContent = meta
    nodes.heroMeta.hidden = !meta
    nodes.heroId.textContent = pure.identifierLine(item)
    nodes.heroStart.hidden = stage !== 'queued'
    nodes.heroStart.disabled = busy
  }

  function render() {
    var trashed = pure.viewRows(records, 'trash', '')
    var trashTab = nodes.filters.querySelector('[data-filter="trash"]')
    if (trashTab) trashTab.hidden = trashed.length === 0 && filter !== 'trash'

    var rows
    if (filter === 'archived') rows = pure.viewRows(records, 'archived', '')
    else if (filter === 'trash') rows = trashed
    else if (filter === 'all') rows = pure.viewRows(records, 'active', '')
    else rows = pure.viewRows(records, 'active', filter)

    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''
    nodes.list.textContent = ''
    heroRecord = null

    if (rows.length === 0) {
      nodes.hero.hidden = true
      nodes.noteWrap.dataset.empty = 'true'
      nodes.retry.hidden = true
      var emptyKey = filter === 'archived' ? 'emptyArchived' : filter === 'trash' ? 'emptyTrash' : 'emptyActive'
      nodes.note.textContent = t(emptyKey)
      return
    }

    nodes.noteWrap.dataset.empty = 'false'
    var listRows = rows
    if (filter === 'all' || filter === 'reading') {
      var focus = rows.find(function (r) { return pure.stageOf(r) === 'reading' }) || rows.find(function (r) { return pure.stageOf(r) === 'queued' })
      if (focus) {
        renderHero(focus)
        listRows = rows.filter(function (r) { return r.id !== focus.id })
      } else {
        nodes.hero.hidden = true
      }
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
      var st = pure.stageOf(item)
      var tag = el('span', 'sc-tag', t(pure.stageKey(st)))
      var tone = stageTone(st)
      if (tone) tag.dataset.tone = tone
      meta.appendChild(tag)
      var info = pure.metaOf(item) || pure.identifierLine(item)
      if (info) meta.appendChild(el('span', '', info))
      main.appendChild(meta)
      main.addEventListener('click', function () { openRecord(item.id, 'edit') })
      li.appendChild(main)
      nodes.list.appendChild(li)
    })
  }

  nodes.heroTitle.addEventListener('click', function () {
    if (heroRecord) openRecord(heroRecord.id, 'edit')
  })

  nodes.heroOpen.addEventListener('click', function () {
    if (heroRecord) openRecord(heroRecord.id, 'edit')
  })

  nodes.heroStart.addEventListener('click', function () {
    if (!heroRecord || !widget || busy) return
    busy = true
    nodes.heroStart.disabled = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'update',
      id: heroRecord.id,
      expectedRevision: heroRecord.revision,
      patch: { stage: 'reading' },
    }).then(function () {
      busy = false
      setStatus(t('saved'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      busy = false
      nodes.heroStart.disabled = false
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
    })
  })

  function submitQuick() {
    var raw = nodes.quickInput.value.trim()
    if (!raw || !widget || busy) return
    var doiMatch = raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '')
    if (/^10\.\d{4,9}\/\S+$/.test(doiMatch)) {
      nodes.quickInput.value = ''
      openRecord(undefined, 'create', { doi: doiMatch })
      return
    }
    var arxivMatch = raw.match(/(?:arxiv\.org\/(?:abs|pdf)\/)?(\d{4}\.\d{4,5})(v\d+)?/i)
    if (arxivMatch && raw.length < 80) {
      nodes.quickInput.value = ''
      openRecord(undefined, 'create', {
        arxivId: arxivMatch[1],
        arxivVersion: arxivMatch[2] || '',
        url: 'https://arxiv.org/abs/' + arxivMatch[1] + (arxivMatch[2] || ''),
        format: 'preprint',
      })
      return
    }
    busy = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'create',
      record: { kind: 'literature', title: raw, stage: 'queued' },
    }).then(function () {
      busy = false
      nodes.quickInput.value = ''
      setStatus(t('saved'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      busy = false
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
    })
  }

  nodes.quickInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      submitQuick()
    }
  })

  var quickSubmit = card.querySelector('[data-action="quick-submit"]')
  if (quickSubmit) quickSubmit.addEventListener('click', submitQuick)

  nodes.create.addEventListener('click', function () { openRecord(undefined, 'create') })

  nodes.filters.addEventListener('click', function (event) {
    var btn = event.target instanceof Element ? event.target.closest('[data-filter]') : null
    if (!btn || !btn.dataset.filter) return
    filter = btn.dataset.filter
    nodes.filters.querySelectorAll('[data-filter]').forEach(function (tab) {
      tab.setAttribute('aria-selected', String(tab.dataset.filter === filter))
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
      kind: 'literature',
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

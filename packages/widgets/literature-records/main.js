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
    heroBibtex: card.querySelector('[data-action="hero-bibtex"]'),
    heroOpen: card.querySelector('[data-action="hero-open"]'),
    dup: card.querySelector('[data-role="dup"]'),
    dupText: card.querySelector('[data-role="dup-text"]'),
    dupMerge: card.querySelector('[data-action="dup-merge"]'),
    dupOpen: card.querySelector('[data-action="dup-open"]'),
    dupClose: card.querySelector('[data-action="dup-close"]'),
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
  var dupState = null
  var busy = false
  var feed = null

  function setStatus(msg, tone) {
    nodes.status.textContent = msg || ''
    nodes.status.hidden = !msg
    nodes.status.dataset.tone = tone || 'neutral'
    nodes.sr.textContent = msg || ''
  }

  function hideDup() {
    dupState = null
    if (nodes.dup) nodes.dup.hidden = true
  }

  function showDup(res) {
    var zh = sc ? sc.isZh() : true
    dupState = res
    var hasPatch = res.missingPatch && Object.keys(res.missingPatch).length > 0
    nodes.dupText.textContent = (zh ? '已存在（按 ' : 'Duplicate (') + String(res.reason || '').toUpperCase() + (zh ? '）：' : '): ') + (res.existing ? res.existing.title : '')
    nodes.dupMerge.hidden = !hasPatch
    nodes.dup.hidden = false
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
    if (nodes.heroBibtex) nodes.heroBibtex.textContent = 'BibTeX'
    nodes.heroOpen.textContent = zh ? '记笔记' : 'Take notes'
    card.querySelector('[data-role="capture-label"]').textContent = zh ? '收录文献' : 'Add a paper'
    nodes.dupMerge.textContent = zh ? '补全空字段' : 'Fill missing'
    nodes.dupOpen.textContent = zh ? '打开已有' : 'Open existing'
    nodes.quickInput.title = zh ? '粘贴标题、DOI、arXiv 或 BibTeX，回车收录' : 'Paste a title, DOI, arXiv or BibTeX and press Enter'
    nodes.quickInput.placeholder = document.documentElement.hasAttribute('data-task')
      ? (zh ? '标题、DOI、arXiv 或 BibTeX' : 'Title, DOI, arXiv or BibTeX')
      : (zh ? '标题、DOI、arXiv 或 BibTeX，回车收录…' : 'Title, DOI, arXiv, or BibTeX…')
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
      nodes.noteWrap.toggleAttribute('data-capture', filter === 'all')
      nodes.retry.hidden = true
      var emptyKey = filter === 'archived' ? 'emptyArchived' : filter === 'trash' ? 'emptyTrash' : 'emptyActive'
      var zh = sc ? sc.isZh() : true
      if (filter === 'all') nodes.note.textContent = document.documentElement.hasAttribute('data-task') ? nodes.quickInput.title : t(emptyKey)
      else if (emptyKey === 'emptyActive') nodes.note.textContent = zh ? '这个阅读阶段还没有文献' : 'No papers at this stage'
      else nodes.note.textContent = t(emptyKey)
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

  card.querySelector('[data-action="capture"]').addEventListener('click', function () {
    nodes.quickInput.focus()
  })

  nodes.heroTitle.addEventListener('click', function () {
    if (heroRecord) openRecord(heroRecord.id, 'edit')
  })

  nodes.heroOpen.addEventListener('click', function () {
    if (heroRecord) sc.open({ kind: 'literature', id: heroRecord.id, mode: 'edit', tab: 'notes' }).catch(function (err) { setStatus(err.message, 'error') })
  })

  if (nodes.heroBibtex) {
    nodes.heroBibtex.addEventListener('click', function () {
      if (!heroRecord || !sc || typeof sc.formatBibtex !== 'function') return
      var zh = sc.isZh()
      var bib = sc.formatBibtex(heroRecord)
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(bib).then(function () {
          setStatus(zh ? '已复制 BibTeX' : 'BibTeX copied', 'ok')
        }, function () {
          setStatus(zh ? '复制失败' : 'Copy failed', 'error')
        })
      }
    })
  }

  nodes.dupClose.addEventListener('click', hideDup)
  nodes.dupOpen.addEventListener('click', function () {
    if (dupState && dupState.existing) {
      openRecord(dupState.existing.id, 'edit')
      hideDup()
    }
  })
  nodes.dupMerge.addEventListener('click', function () {
    if (!dupState || !dupState.existing || !dupState.missingPatch || !widget || busy) return
    busy = true
    setStatus(t('saving'), 'neutral')
    widget.call('widget-board:records.write', {
      op: 'update',
      id: dupState.existing.id,
      expectedRevision: dupState.existing.revision,
      patch: dupState.missingPatch,
    }).then(function () {
      busy = false
      hideDup()
      nodes.quickInput.value = ''
      setStatus(t('saved'), 'ok')
      if (feed) feed.refresh()
    }, function (err) {
      busy = false
      setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
    })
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

  function looksCapturable(raw) {
    if (/^@[a-z]+\s*\{/i.test(raw)) return true
    var cleanDoi = raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '')
    if (/^10\.\d{4,9}\/\S+$/.test(cleanDoi)) return true
    if (/^(?:https?:\/\/)?(?:arxiv\.org\/(?:abs|pdf)\/)?(?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})(?:v\d+)?(?:\.pdf)?$/i.test(raw) && raw.length < 120) return true
    return false
  }

  function submitQuick() {
    var raw = nodes.quickInput.value.trim()
    if (!raw || !widget || busy) return
    hideDup()
    var zh = sc ? sc.isZh() : true
    if (looksCapturable(raw)) {
      busy = true
      setStatus(zh ? '正在识别并查重…' : 'Capturing metadata…', 'neutral')
      widget.call('literature.capture', { input: raw }).then(function (res) {
        busy = false
        if (res && res.status === 'created') {
          nodes.quickInput.value = ''
          setStatus(zh ? '已收录为待读文献' : 'Added as queued', 'ok')
          if (feed) feed.refresh()
          return
        }
        if (res && res.status === 'duplicate') {
          setStatus('', 'neutral')
          showDup(res)
          return
        }
        setStatus((res && res.reason) || t('saveFailed'), 'error')
      }, function (err) {
        busy = false
        setStatus(err && err.message ? err.message : t('saveFailed'), 'error')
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
    feed = sc.bindRecords({ views: nodes.filters,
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

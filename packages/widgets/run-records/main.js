/*
 * 运行记录卡主脚本（D7、D36）：聚焦最近一次运行的关键指标与相对前一次的变化量，
 * 并用细对比条呈现同指标的数值分布；点击条目或「记一次运行」在右侧抽屉完成完整编辑。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.rn')
  if (!card) return

  var copy = root.RunRecordsCopy
  var pure = root.RunRecords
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
    filters: card.querySelector('[data-role="filters"]'),
    hero: card.querySelector('[data-role="hero"]'),
    heroKpi: card.querySelector('[data-role="hero-kpi"]'),
    heroDelta: card.querySelector('[data-role="hero-delta"]'),
    heroStatus: card.querySelector('[data-role="hero-status"]'),
    heroTitle: card.querySelector('[data-role="hero-title"]'),
    heroSub: card.querySelector('[data-role="hero-sub"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    status: card.querySelector('[data-role="status"]'),
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var filter = 'all'
  var feed = null

  function setStatus(msg, tone) {
    nodes.status.textContent = msg || ''
    nodes.status.hidden = !msg
    nodes.status.dataset.tone = tone || 'neutral'
    nodes.sr.textContent = msg || ''
  }

  function statusTone(st) {
    if (st === 'succeeded') return 'ok'
    if (st === 'running') return 'warn'
    if (st === 'failed') return 'danger'
    return ''
  }

  function parseNumeric(val) {
    if (typeof val !== 'string') return null
    var m = val.trim().match(/^-?\d+(?:\.\d+)?/)
    if (!m) return null
    var n = Number(m[0])
    return Number.isFinite(n) ? n : null
  }

  function primaryMetric(record) {
    var list = pure.entriesOf(record, 'metrics')
    if (list.length === 0) return null
    var first = list[0]
    return {
      name: String(first.name).trim(),
      value: String(first.value).trim(),
      unit: typeof first.unit === 'string' ? first.unit.trim() : '',
      num: parseNumeric(first.value),
    }
  }

  function formatMetricVal(m) {
    return m.unit ? (m.value + ' ' + m.unit) : m.value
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
    var map = {
      all: zh ? '全部' : 'All',
      succeeded: t('statusSucceeded'),
      running: t('statusRunning'),
      planned: t('statusPlanned'),
      failed: t('statusFailed'),
      archived: t('archived'),
      trash: t('trash'),
    }
    nodes.filters.querySelectorAll('[data-filter]').forEach(function (tab) {
      tab.textContent = map[tab.dataset.filter] || tab.dataset.filter
    })
  }

  function openRecord(id, mode) {
    if (!sc) return
    sc.open({ kind: 'run', id: id, mode: mode || 'edit' }).catch(function (err) {
      setStatus(err && err.message ? err.message : String(err), 'error')
    })
  }

  function renderHero(item, rows) {
    var m = primaryMetric(item)
    var st = pure.statusOf(item)
    nodes.hero.hidden = false
    nodes.hero.dataset.id = item.id
    nodes.heroKpi.textContent = m ? formatMetricVal(m) : t(pure.statusKey(st))
    nodes.heroKpi.dataset.tone = statusTone(st)
    nodes.heroStatus.textContent = t(pure.statusKey(st))
    nodes.heroStatus.dataset.tone = statusTone(st)

    nodes.heroDelta.hidden = true
    if (m && m.num !== null) {
      var prev = rows.slice(1).find(function (other) {
        var om = primaryMetric(other)
        return om && om.name === m.name && om.num !== null
      })
      if (prev) {
        var pm = primaryMetric(prev)
        var diff = m.num - pm.num
        if (Math.abs(diff) > 1e-9) {
          var sign = diff > 0 ? '+' : ''
          var rounded = Math.round(diff * 1000) / 1000
          nodes.heroDelta.textContent = sign + String(rounded) + (m.unit ? ' ' + m.unit : '')
          nodes.heroDelta.dataset.tone = diff > 0 ? 'ok' : 'warn'
          nodes.heroDelta.hidden = false
        }
      }
    }

    nodes.heroTitle.textContent = item.title
    nodes.heroTitle.dataset.id = item.id
    var parts = []
    if (m) parts.push(m.name)
    var ds = pure.datasetsLine(item, '')
    if (ds) parts.push(ds)
    var env = pure.textOf(item, 'environment')
    if (env) parts.push(env)
    nodes.heroSub.textContent = parts.join(' · ')
    nodes.heroSub.hidden = parts.length === 0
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
    var heroMetricName = ''
    if (filter === 'all' || filter === 'succeeded' || filter === 'running') {
      renderHero(rows[0], rows)
      var hm = primaryMetric(rows[0])
      if (hm) heroMetricName = hm.name
      listRows = rows.slice(1)
    } else {
      nodes.hero.hidden = true
    }

    var nums = rows.map(function (r) {
      var m = primaryMetric(r)
      return m && (!heroMetricName || m.name === heroMetricName) && m.num !== null ? Math.abs(m.num) : null
    }).filter(function (v) { return v !== null })
    var maxVal = nums.length >= 2 ? Math.max.apply(null, nums) : 0

    listRows.forEach(function (item) {
      var li = el('li', 'sc-row')
      li.dataset.id = item.id
      var st = pure.statusOf(item)
      var dot = el('span', 'sc-dot')
      dot.dataset.tone = statusTone(st)
      dot.setAttribute('aria-hidden', 'true')
      li.appendChild(dot)

      var wrap = el('div', 'rn__row-body')
      var main = el('button', 'sc-row__main')
      main.type = 'button'
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      meta.appendChild(el('span', '', t(pure.statusKey(st))))
      var time = pure.timeLine(item)
      if (time) meta.appendChild(el('span', '', time))
      main.appendChild(meta)
      main.addEventListener('click', function () { openRecord(item.id, 'edit') })
      wrap.appendChild(main)

      var m = primaryMetric(item)
      if (m && m.num !== null && maxVal > 0 && (!heroMetricName || m.name === heroMetricName)) {
        var track = el('div', 'sc-bar-track')
        var fill = el('span', 'sc-bar-fill')
        fill.style.width = Math.max(8, Math.min(100, Math.round((Math.abs(m.num) / maxVal) * 100))) + '%'
        track.appendChild(fill)
        wrap.appendChild(track)
      }
      li.appendChild(wrap)

      if (m) {
        var pill = el('span', 'sc-tag', formatMetricVal(m))
        pill.dataset.tone = statusTone(st)
        li.appendChild(pill)
      }
      nodes.list.appendChild(li)
    })
  }

  nodes.heroTitle.addEventListener('click', function () {
    if (nodes.heroTitle.dataset.id) openRecord(nodes.heroTitle.dataset.id, 'edit')
  })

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
      kind: 'run',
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

/* 研究记录卡主脚本（D7、D36）：展示方法标签、结论摘要与证据条数，点击在右侧抽屉完整编辑。 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.rs')
  if (!card) return
  var copy = root.ResearchRecordsCopy
  var pure = root.ResearchRecords
  var widget = window.widget
  var sc = widget && widget.scholar
  function t(k, v) { return sc ? sc.t(copy, k, v) : k }
  function el(tag, c, x) { return sc ? sc.el(tag, c, x) : document.createElement(tag) }
  var nodes = {
    kicker: card.querySelector('[data-field="kicker"]'),
    title: card.querySelector('[data-field="title"]'),
    count: card.querySelector('[data-role="count"]'),
    create: card.querySelector('[data-action="create"]'),
    failure: card.querySelector('[data-role="failure"]'),
    summary: card.querySelector('[data-role="run-summary"]'),
    total: card.querySelector('[data-role="total"]'),
    unit: card.querySelector('[data-role="unit"]'),
    arcs: card.querySelector('[data-role="arcs"]'),
    legend: card.querySelector('[data-role="legend"]'),
    recent: card.querySelector('[data-role="recent"]'),
    runError: card.querySelector('.rs__error'),
    runErrorText: card.querySelector('[data-role="run-error"]'),
    retryRuns: card.querySelector('[data-action="retry-runs"]'),
    views: card.querySelector('[data-role="views"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
  }
  var records = []
  var view = 'active'
  var feed = null
  let request = 0
  function isTask() { return document.documentElement.hasAttribute('data-task') }
  function openRecord(target) {
    nodes.failure.hidden = true
    sc.open(target).catch(error => {
      nodes.failure.textContent = error.message
      nodes.failure.hidden = false
    })
  }
  function applyLabels() {
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var k = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = k; nodes.kicker.hidden = !k
    nodes.create.textContent = '+ ' + (isTask() ? (sc.isZh() ? '新建方案' : 'New plan') : t('new'))
    nodes.retry.textContent = nodes.retryRuns.textContent = t('retry')
    nodes.views.querySelectorAll('[data-view]').forEach(function (b) { b.textContent = t(b.dataset.view) })
  }

  function statusText(status) {
    return t(pure.RUN_STATUSES.includes(status) ? pure.runStatusKey(status) : 'unknown')
  }

  function drawRuns(summary) {
    const zh = sc.isZh()
    nodes.total.textContent = String(summary.total)
    nodes.total.toggleAttribute('data-long', summary.total >= 1000)
    nodes.unit.textContent = zh ? '关联运行' : 'Runs'
    nodes.summary.setAttribute('aria-label', zh ? '关联运行的状态分布与最近更新' : 'Linked run statuses and recent updates')
    nodes.arcs.replaceChildren()
    nodes.legend.replaceChildren()
    nodes.recent.replaceChildren()
    let offset = 0
    for (const { status, count } of summary.segments) {
      const length = count / summary.total * 100
      const gap = summary.segments.length > 1 ? Math.min(1, length / 4) : 0
      const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      arc.dataset.status = status
      arc.setAttribute('cx', '50')
      arc.setAttribute('cy', '50')
      arc.setAttribute('r', '45')
      arc.setAttribute('pathLength', '100')
      arc.setAttribute('stroke-dasharray', (length - gap) + ' 100')
      arc.setAttribute('stroke-dashoffset', String(-offset - gap / 2))
      nodes.arcs.append(arc)
      offset += length
      const key = el('span', 'rs__key', statusText(status))
      key.dataset.status = status
      key.append(el('b', '', String(count)))
      nodes.legend.append(key)
    }
    if (!summary.total) {
      nodes.legend.textContent = zh ? '还没有关联运行' : 'No linked runs yet'
      nodes.recent.textContent = zh ? '在方案旁点「新建运行」，记录一次实验。' : 'Select New run beside a plan to log an experiment.'
    }
    for (const run of summary.recent) {
      const button = el('button', 'rs__run')
      button.type = 'button'
      button.dataset.status = run.status
      button.title = [run.title, pure.runTimeLine(run)].filter(Boolean).join(' · ')
      button.append(el('span', 'rs__run-name', run.title), el('span', 'rs__status', statusText(run.status)))
      button.addEventListener('click', () => openRecord({ kind: 'run', id: run.id, mode: 'view' }))
      nodes.recent.append(button)
    }
    nodes.summary.hidden = false
  }

  // 订阅随任一记录更新，但只携带方案。额外读取限定为工作台活跃页，迟到的响应不覆盖新视图。
  async function loadRuns(plans) {
    const current = ++request
    nodes.runError.hidden = true
    if (!isTask() || view !== 'active' || !plans.length) {
      nodes.summary.hidden = true
      return
    }
    let runs
    try {
      runs = await sc.readAll({ kind: 'run' })
    } catch (error) {
      if (current !== request) return
      nodes.summary.hidden = true
      nodes.runErrorText.textContent = t('runsFailed') + ' · ' + error.message
      nodes.runError.hidden = false
      return
    }
    if (current === request) drawRuns(pure.runSummary(plans, runs))
  }

  function render() {
    var zh = sc ? sc.isZh() : true
    var rows = pure.viewRows(records, view, '')
    card.dataset.view = view
    nodes.count.textContent = rows.length ? String(rows.length) : ''
    void loadRuns(rows)
    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.noteWrap.dataset.empty = 'true'; nodes.retry.hidden = true
      nodes.note.textContent = t(view === 'archived' ? 'emptyArchived' : view === 'trash' ? 'emptyTrash' : 'emptyActive')
      if (isTask() && view === 'active') {
        nodes.note.replaceChildren(
          el('strong', '', zh ? '记录实验方案' : 'Plan an experiment'),
          el('span', '', zh ? '点「新建方案」写下研究问题，再关联每次运行。' : 'Use New plan to record your question and link runs.')
        )
      }
      return
    }
    nodes.noteWrap.dataset.empty = 'false'
    rows.forEach(function (item) {
      var li = el('li', 'sc-row'); li.dataset.id = item.id
      var main = el('button', 'sc-row__main'); main.type = 'button'
      main.title = item.title
      main.appendChild(el('span', 'sc-row__title', item.title))
      var meta = el('span', 'sc-row__meta')
      meta.appendChild(el('span', 'sc-tag', t(pure.methodKey(pure.methodOf(item)))))
      var ev = pure.evidenceCount(item)
      if (ev > 0) meta.appendChild(el('span', 'sc-tag', zh ? ev + ' 证据' : ev + ' evidence'))
      var sum = pure.summaryOf(item, '')
      if (sum) meta.appendChild(el('span', '', sum.slice(0, 72)))
      main.appendChild(meta)
      if (isTask() && view === 'active') {
        const metrics = pure.entriesOf(item, 'metrics').slice(0, 3)
        if (metrics.length) {
          const strip = el('span', 'rs__metrics')
          for (const metric of metrics) {
            const metricNode = el('span', '', metric.name)
            metricNode.title = pure.entryLine(metric)
            metricNode.append(el('b', '', [metric.value, metric.unit].filter(Boolean).join(' ')))
            strip.append(metricNode)
          }
          main.append(strip)
        }
      }
      main.addEventListener('click', () => openRecord({ kind: 'research', id: item.id, mode: 'edit' }))
      li.appendChild(main)
      if (view === 'active') {
        var run = el('button', 'sc-btn sc-btn--xs sc-preview-hide', t('newRun'))
        run.type = 'button'
        run.addEventListener('click', function () {
          openRecord({ kind: 'run', mode: 'create', prefill: {
            title: item.title, status: 'planned', plan: { kind: 'research', id: item.id },
          } })
        })
        li.appendChild(run)
      }
      nodes.list.appendChild(li)
    })
  }
  nodes.create.addEventListener('click', () => openRecord({ kind: 'research', mode: 'create' }))
  nodes.views.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-view]') : null
    if (!b) return; view = b.dataset.view
    nodes.views.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab.dataset.view === view)) })
    nodes.failure.hidden = true
    card.querySelector('.rs__body').scrollTop = 0
  })
  nodes.retryRuns.addEventListener('click', () => loadRuns(pure.viewRows(records, view, '')))
  function notice(error) {
    request++
    nodes.summary.hidden = nodes.runError.hidden = true
    card.dataset.state = error ? 'failed' : 'loading'
    nodes.count.textContent = ''
    nodes.noteWrap.dataset.empty = 'true'
    nodes.note.textContent = error ? t('failed') + ' · ' + error : t('loading')
    nodes.retry.hidden = !error
  }
  nodes.retry.addEventListener('click', function () { notice(); if (feed) feed.refresh() })
  applyLabels(); if (widget) widget.onProps(applyLabels)
  if (sc) feed = sc.bindRecords({
    views: nodes.views, kind: 'research', onLoading: notice, onError: notice,
    onRecords(l) { records = l; card.dataset.state = 'ready'; render() },
  })
})(typeof globalThis !== 'undefined' ? globalThis : this)

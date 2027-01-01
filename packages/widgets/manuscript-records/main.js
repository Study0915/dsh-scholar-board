/*
 * 小论文卡主脚本（D7、D36）：聚焦最紧迫的在写稿件（倒计时 + 6 步进度条 + 下一步），
 * 下方极简列出其余稿件；点击卡片或「新建」均在右侧大抽屉完成完整编辑。
 */
;(function (root) {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.ms')
  if (!card) return

  var copy = root.ManuscriptsCopy
  var pure = root.Manuscripts
  var widget = window.widget
  var sc = widget && widget.scholar
  function isTask() { return document.documentElement.hasAttribute('data-task') }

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
    views: card.querySelector('[data-role="views"]'),
    hero: card.querySelector('[data-role="hero"]'),
    heroKpi: card.querySelector('[data-role="hero-kpi"]'),
    heroDue: card.querySelector('[data-role="hero-due"]'),
    heroStage: card.querySelector('[data-role="hero-stage"]'),
    heroVenue: card.querySelector('[data-role="hero-venue"]'),
    heroTitle: card.querySelector('[data-role="hero-title"]'),
    heroStepper: card.querySelector('[data-role="hero-stepper"]'),
    heroNext: card.querySelector('[data-role="hero-next"]'),
    heroFoot: card.querySelector('[data-role="hero-foot"]'),
    list: card.querySelector('[data-role="list"]'),
    noteWrap: card.querySelector('[data-role="note-wrap"]'),
    note: card.querySelector('[data-role="note"]'),
    retry: card.querySelector('[data-action="retry"]'),
    status: card.querySelector('[data-role="status"]'),
    sr: card.querySelector('[data-role="sr"]'),
  }

  var records = []
  var currentView = 'active'
  var feed = null

  function setStatus(msg, tone) {
    nodes.status.textContent = msg || ''
    nodes.status.hidden = !msg
    nodes.status.dataset.tone = tone || 'neutral'
    nodes.sr.textContent = msg || ''
  }

  function applyLabels() {
    var props = (widget && widget.props) || {}
    nodes.title.textContent = (typeof props.title === 'string' && props.title.trim()) || t('title')
    var kicker = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    nodes.kicker.textContent = kicker
    nodes.kicker.hidden = !kicker
    nodes.create.textContent = '+ ' + t('new')
    nodes.retry.textContent = t('retry')
    var tabs = nodes.views.querySelectorAll('[data-view]')
    tabs.forEach(function (btn) {
      btn.textContent = t(btn.dataset.view)
    })
  }

  function openRecord(id, mode) {
    if (!sc) return
    sc.open({ kind: 'manuscript', id: id, mode: mode || 'edit' }).catch(function (err) {
      setStatus(err && err.message ? err.message : String(err), 'error')
    })
  }

  function renderTrail(item) {
    var task = isTask()
    var cur = pure.ACTIVE_STAGES.indexOf(item.stage)
    nodes.heroStepper.textContent = ''
    nodes.heroStepper.setAttribute('aria-hidden', String(!task))
    var history = []
    pure.stageTrail(item).forEach(function (step, i) {
      var seg = el('span', 'sc-step')
      if (task) {
        var label = t(pure.stageKey(step.stage))
        seg.dataset.state = step.state
        seg.title = step.date ? label + ' · ' + step.date + ' UTC' : label
        if (step.state !== 'idle') {
          var current = sc.isZh() ? '当前' : 'Current '
          history.push((step.state === 'current' ? current : '') + seg.title)
        }
        seg.appendChild(el('span', '', label))
      } else if (i < cur) seg.dataset.state = 'done'
      else if (i === cur) seg.dataset.state = 'current'
      nodes.heroStepper.appendChild(seg)
    })
    if (task) {
      nodes.heroStepper.setAttribute('role', 'img')
      nodes.heroStepper.setAttribute('aria-label', (sc.isZh() ? '稿件阶段 ' : 'Manuscript stages ') + history.join(' · '))
    }
  }

  function renderHero(item) {
    var zh = sc ? sc.isZh() : true
    var cd = sc ? sc.countdown(item.due, zh) : { label: '—', tone: 'idle' }
    nodes.hero.hidden = false
    nodes.hero.dataset.id = item.id
    nodes.heroKpi.textContent = cd.label
    nodes.heroKpi.dataset.tone = cd.tone
    var date = pure.dueText(item)
    nodes.heroDue.textContent = date
    nodes.heroDue.title = date ? t('due') + ' · ' + date + ' · ' + (item.due.timeZone || 'UTC') : ''
    if (isTask() && date && item.due.kind === 'instant') {
      var tone = pure.dueTone(item)
      nodes.heroKpi.textContent = tone === 'overdue' ? t('overdue') : date.slice(11)
      nodes.heroDue.textContent = (tone === 'overdue' ? date : date.slice(0, 10)) + ' · ' + (item.due.timeZone || 'UTC')
      nodes.heroKpi.dataset.tone = tone === 'overdue' ? 'danger' : tone === 'near' ? 'warn' : 'ok'
    }
    nodes.heroStage.textContent = t(pure.isStage(item.stage) ? pure.stageKey(item.stage) : 'unknown')
    var target = typeof item.target === 'string' ? item.target.trim() : ''
    nodes.heroVenue.textContent = target
    nodes.heroVenue.hidden = !target

    nodes.heroTitle.textContent = item.title
    nodes.heroTitle.dataset.id = item.id

    renderTrail(item)

    var next = typeof item.nextStep === 'string' ? item.nextStep.trim() : ''
    nodes.heroNext.textContent = next ? (t('nextStep') + (zh ? '：' : ' · ') + next) : ''
    nodes.heroNext.hidden = !next

    nodes.heroFoot.textContent = ''
    var openRev = pure.openRevisionCount(item)
    if (openRev > 0) {
      var revTag = el('span', 'sc-tag', t('openRevisionsChip', { n: openRev }))
      revTag.dataset.tone = 'warn'
      nodes.heroFoot.appendChild(revTag)
    }
    var figs = Array.isArray(item.figures) ? item.figures.length : 0
    if (figs > 0) nodes.heroFoot.appendChild(el('span', 'sc-tag', t('figuresChip', { n: figs })))
    var rounds = Array.isArray(item.submissions) ? item.submissions.length : 0
    if (rounds > 0) nodes.heroFoot.appendChild(el('span', 'sc-tag', t('roundsChip', { n: rounds })))
    nodes.heroFoot.hidden = nodes.heroFoot.childNodes.length === 0
  }

  function render() {
    var zh = sc ? sc.isZh() : true

    var rows = pure.viewRows(records, currentView, '')
    card.dataset.view = currentView
    nodes.count.textContent = rows.length > 0 ? String(rows.length) : ''

    nodes.list.textContent = ''
    if (rows.length === 0) {
      nodes.hero.hidden = true
      nodes.noteWrap.dataset.empty = 'true'
      nodes.retry.hidden = true
      var emptyKey = currentView === 'finished' ? 'emptyFinished' : currentView === 'archived' ? 'emptyArchived' : currentView === 'trash' ? 'emptyTrash' : 'emptyActive'
      nodes.note.textContent = t(emptyKey)
      if (isTask() && currentView === 'active') {
        nodes.note.replaceChildren(
          el('strong', '', zh ? '开始一篇稿件' : 'Start a manuscript'),
          el('span', '', zh ? '点击「新建」，记下写作阶段与投稿期限。' : 'Use New to record the stage and submission deadline.')
        )
      }
      return
    }

    nodes.noteWrap.dataset.empty = 'false'
    var listRows = rows
    if (currentView === 'active') {
      renderHero(rows[0])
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
      meta.appendChild(el('span', 'sc-tag', t(pure.stageKey(item.stage))))
      if (typeof item.target === 'string' && item.target.trim()) meta.appendChild(el('span', '', item.target.trim()))
      var openRev = pure.openRevisionCount(item)
      if (openRev > 0) {
        var rTag = el('span', 'sc-tag', t('openRevisionsChip', { n: openRev }))
        rTag.dataset.tone = 'warn'
        meta.appendChild(rTag)
      }
      main.appendChild(meta)
      main.addEventListener('click', function () { openRecord(item.id, 'edit') })
      li.appendChild(main)

      if (item.due && sc) {
        var cd = sc.countdown(item.due, zh)
        var cdTag = el('span', 'sc-tag', cd.label)
        cdTag.dataset.tone = cd.tone
        li.appendChild(cdTag)
      }
      nodes.list.appendChild(li)
    })
  }

  nodes.heroTitle.addEventListener('click', function () {
    if (nodes.heroTitle.dataset.id) openRecord(nodes.heroTitle.dataset.id, 'edit')
  })

  nodes.create.addEventListener('click', function () {
    openRecord(undefined, 'create')
  })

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
    feed = sc.bindRecords({ views: nodes.views,
      kind: 'manuscript',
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

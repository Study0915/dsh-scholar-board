/* 完整编辑、版本沿用、核查和恢复均在统一抽屉进行。 */
;(function () {
  'use strict'
  const widget = window.widget
  const { el, bindRecords, open } = widget.scholar
  const t = (key, vars) => widget.scholar.t(undefined, key, vars)
  const card = document.querySelector('.standards')
  const node = selector => card.querySelector(selector)
  const create = node('[data-action="create"]')
  const search = node('input[type="search"]')
  const views = node('[data-role="views"]')
  const chips = [...views.querySelectorAll('[data-view]')]
  const count = node('[data-role="count"]')
  const body = node('.standards__body')
  const list = node('[data-role="list"]')
  const retention = node('[data-role="retention"]')
  const more = node('[data-action="more"]')
  const empty = node('[data-role="empty"]')
  const note = node('[data-role="note"]')
  const retry = node('[data-action="retry"]')
  const status = node('[data-role="status"]')
  const pageSize = 24
  let limit = pageSize
  let feed
  let view = 'active'
  let records = []

  function labels() {
    node('[data-field="title"]').textContent = widget.props.title?.trim() || t('title')
    node('[data-field="kicker"]').textContent = widget.props.kicker?.trim() || ''
    search.placeholder = t('searchHint')
    search.setAttribute('aria-label', t('search'))
    views.setAttribute('aria-label', t('views'))
    for (const chip of chips) chip.textContent = t(chip.dataset.view)
    create.textContent = t('create')
    more.textContent = t('more')
    retry.textContent = t('retry')
    retention.textContent = t('retention')
    if (card.dataset.state === 'loading') note.textContent = t('loading')
  }

  function showDrawer(request) {
    status.hidden = true
    // 快照和离线演示可能没有编辑抽屉，保留列表并在卡内说明原因。
    open({ kind: 'standard', ...request }).catch(error => {
      status.textContent = error.message || String(error)
      status.hidden = false
      body.scrollTop = 0
    })
  }

  function rowOf({ record, edition, tab, hint, entryId }) {
    const row = el('li', 'sc-row')
    row.dataset.id = record.id
    const main = el('button', 'sc-row__main')
    main.type = 'button'
    main.dataset.tab = 'basic'
    main.title = edition + ' · ' + record.title
    const top = el('span', 'standards__edition')
    const label = record.checkedAt ? t('checked', { date: record.checkedAt }) : t('pending')
    const check = el('span', 'standards__check')
    const dot = el('span', 'sc-dot')
    dot.dataset.tone = record.checkedAt ? 'ok' : 'warn'
    check.append(dot, label)
    top.append(el('strong', '', edition), check)
    main.append(top, el('span', 'sc-row__title', record.title))
    const links = el('div', 'sc-row__aside sc-preview-hide')
    for (const key of ['sections', 'changes']) {
      const n = record[key]?.length || 0
      const button = el('button', 'sc-btn sc-btn--xs', (key === 'changes' ? 'CR' : t(key)) + ' ' + n)
      button.type = 'button'
      button.dataset.tab = key
      button.title = t(key)
      button.setAttribute('aria-label', t(key) + ' ' + n + ' · ' + edition)
      if (key === tab) {
        button.dataset.match = 'true'
        // 旧包允许更长的条目 id。超出 records.open 的上限时只定位子页。
        const target = key + ':' + entryId
        if (entryId && target.length <= 40) button.dataset.target = target
        main.dataset.target = button.dataset.target || key
      }
      links.append(button)
    }
    if (hint) {
      const excerpt = el('span', 'standards__hint', hint)
      excerpt.title = hint
      links.append(excerpt)
    }
    row.append(main, links)
    return row
  }

  function render() {
    if (card.dataset.state !== 'ready') return
    const rows = StandardRecords.viewRows(records, view, search.value)
    count.textContent = t('count', { n: rows.length })
    retention.hidden = view !== 'trash' || !rows.length
    more.hidden = limit >= rows.length
    empty.hidden = rows.length > 0
    retry.hidden = true
    if (!rows.length) note.textContent = t('empty-' + (search.value.trim() ? 'search' : view))
    const active = document.activeElement
    const id = active?.closest('[data-id]')?.dataset.id
    list.replaceChildren(...rows.slice(0, limit).map(rowOf))
    if (id && document.hasFocus()) {
      const row = [...list.children].find(item => item.dataset.id === id)
      const button = row && [...row.querySelectorAll('button')].find(item => item.dataset.tab === active.dataset.tab)
      ;(button || search).focus({ preventScroll: true })
    }
  }

  function showNotice(message) {
    card.dataset.state = message ? 'failed' : 'loading'
    count.textContent = ''
    list.replaceChildren()
    empty.hidden = false
    retention.hidden = more.hidden = true
    retry.hidden = !message
    note.textContent = message ? t('failed') + ' · ' + message : t('loading')
  }

  function showRecords(data) {
    records = data
    card.dataset.state = 'ready'
    render()
  }

  function resetResults() {
    status.hidden = true
    body.scrollTop = 0
    limit = pageSize
    render()
  }

  create.addEventListener('click', () => showDrawer({ mode: 'create' }))
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-tab]')
    if (button) showDrawer({ mode: 'edit', id: button.closest('[data-id]').dataset.id, tab: button.dataset.target || button.dataset.tab })
  })
  search.addEventListener('input', resetResults)
  search.addEventListener('keydown', event => {
    if (event.isComposing || event.key !== 'Enter') return
    event.preventDefault()
    list.firstElementChild?.querySelector('.sc-row__main').click()
  })
  views.addEventListener('click', event => {
    const button = event.target.closest('[data-view]')
    if (!button) return
    view = button.dataset.view
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip === button))
    resetResults()
  })
  more.addEventListener('click', () => {
    const start = limit
    limit += pageSize
    render()
    list.children[start]?.querySelector('button').focus()
  })
  retry.addEventListener('click', () => {
    showNotice()
    void feed.refresh()
  })

  function initialize() {
    labels()
    if (widget.size.placement === 'preview') {
      showRecords([{
        kind: 'standard', id: 'preview', title: t('sampleTitle'),
        organization: t('sample'), number: 'TS 002', release: '18', version: '18.2.0',
      }])
    } else if (!feed) {
      feed = bindRecords({ kind: 'standard', views, onLoading: showNotice, onError: showNotice, onRecords: showRecords })
    } else render()
  }
  widget.onProps(initialize)
  if (widget.size) initialize()
})()

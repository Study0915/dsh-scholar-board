;(function (root) {
  'use strict'

  /** 用原记录的修订号追加一条阅读笔记，详细编辑器仍负责其余字段。 */
  root.createReadingFocus = function (ctx) {
    var find = function (role) { return ctx.card.querySelector('[data-role="' + role + '"]') }
    var action = function (name) { return ctx.card.querySelector('[data-action="' + name + '"]') }
    var panel = find('reading-focus')
    var primary = action('focus-primary')
    var title = action('focus-open')
    var dialog = find('reading-capture')
    var location = find('capture-location')
    var note = find('capture-note')
    var save = action('capture-save')
    var active = null
    var draft = null
    var pending = false
    var preview = false

    function label(zh, en) { return ctx.isZh() ? zh : en }

    function report(node, message) {
      node.textContent = message
      node.hidden = message === ''
    }

    function recent(record) {
      var entries = ctx.pure.readingOf(record)
      return entries.reduce(function (latest, entry) {
        return latest === null || entry.date >= latest.date ? entry : latest
      }, null)
    }

    function render(records) {
      var reading = records.filter(function (record) { return record.stage === 'reading' })
      var priorities = new Map(reading.map(function (record) { return [record.id, recent(record)?.date ?? ''] }))
      reading.sort(function (left, right) {
        return priorities.get(right.id).localeCompare(priorities.get(left.id)) || String(right.updatedAt).localeCompare(String(left.updatedAt)) || left.id.localeCompare(right.id)
      })
      active = reading[0] ?? records.find(function (record) { return record.stage === 'queued' }) ?? null
      panel.hidden = active === null
      preview = !ctx.live || ctx.widget.size?.placement === 'preview'
      action('browse').disabled = preview
      if (ctx.card.dataset.browsing !== 'true') action('browse').textContent = label('全部文献', 'All papers')
      if (active === null) return false
      var entry = recent(active)
      title.dataset.id = active.id
      title.textContent = active.title
      title.disabled = preview
      find('focus-stage').textContent = active.stage === 'reading' ? label('继续阅读', 'Continue reading') : label('下一篇待读', 'Up next')
      find('focus-location').textContent = entry?.location || label('尚未记录阅读位置', 'No reading position recorded')
      report(find('focus-note'), entry?.note || entry?.understanding || '')
      primary.textContent = active.stage === 'reading' ? label('记一条笔记', 'Add a note') : label('开始阅读', 'Start reading')
      primary.disabled = preview || pending
      return true
    }

    function write(record, patch, status, onSuccess) {
      pending = true
      save.disabled = true
      primary.disabled = true
      report(status, ctx.t('saving'))
      ctx.widget.call('widget-board:records.write', { op: 'update', id: record.id, expectedRevision: record.revision, patch: patch }).then(function (result) {
        pending = false
        save.disabled = false
        primary.disabled = preview
        report(status, ctx.t('saved'))
        onSuccess(result.record)
        ctx.refresh()
      }, function (error) {
        pending = false
        save.disabled = false
        primary.disabled = preview
        report(status, ctx.t('saveFailed') + ' · ' + String(error.message ?? error))
        // 新修订只成为下一次明确保存的依据，当前用户的两项输入原样保留。
        if (draft?.id === record.id) {
          ctx.widget.call('widget-board:records.read', { ids: [record.id] }).then(function (result) {
            if (draft?.id === record.id && result.records[0]?.stage === 'reading') draft = result.records[0]
          }, function () { /* 保留当前保存错误，用户仍可复制输入。 */ })
        }
        ctx.refresh()
      })
    }

    title.addEventListener('click', function () { if (active !== null && !preview) ctx.open(active) })
    primary.addEventListener('click', function () {
      if (active === null || preview || pending) return
      if (active.stage === 'queued') {
        write(active, { stage: 'reading' }, find('focus-feedback'), function (record) {
          if (record.id === active?.id) active = record
        })
        return
      }
      if (draft?.id !== active.id) {
        note.value = ''
        location.value = ''
      }
      draft = active
      find('capture-title').textContent = label('记一条笔记', 'Add a note')
      find('capture-paper').textContent = active.title
      find('capture-location-label').textContent = label('阅读位置（可选）', 'Reading position (optional)')
      find('capture-note-label').textContent = label('笔记', 'Note')
      action('capture-close').textContent = ctx.t('close')
      save.textContent = ctx.t('save')
      report(find('capture-feedback'), '')
      dialog.showModal()
      note.focus()
    })
    save.addEventListener('click', function () {
      if (pending || draft === null) return
      var content = note.value.trim()
      if (content === '') {
        report(find('capture-feedback'), label('请先写一条笔记。', 'Enter a note first.'))
        note.focus()
        return
      }
      var entry = { id: 'reading-' + Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36), note: content }
      var place = location.value.trim()
      if (place !== '') entry.location = place
      entry.at = { kind: 'date', date: ctx.pure.todayText(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }
      var previous = Array.isArray(draft.reading) ? draft.reading : []
      write(draft, { reading: previous.concat(entry) }, find('capture-feedback'), function () {
        draft = null
        dialog.close()
        report(find('focus-feedback'), ctx.t('saved'))
      })
    })
    action('capture-close').addEventListener('click', function () { if (!pending) dialog.close() })
    dialog.addEventListener('cancel', function (event) { if (pending) event.preventDefault() })

    return { render: render }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this)

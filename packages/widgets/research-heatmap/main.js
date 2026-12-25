/*
 * 科研活跃热力图（D7、D16、D36）：从共享领域记录的真实时间字段按日聚合，
 * 动态计算格子像素边长适配任意盒子宽度，绝不出现横向溢出。
 */
;(function () {
  'use strict'
  if (typeof document === 'undefined') return
  var card = document.querySelector('.rh')
  if (!card) return

  var widget = window.widget
  var sc = widget && widget.scholar
  var grid = card.querySelector('[data-role="grid"]')
  var wrap = card.querySelector('[data-role="wrap"]')
  var tip = card.querySelector('[data-role="tip"]')
  var totalEl = card.querySelector('[data-role="total"]')
  var rangeEl = card.querySelector('[data-role="range"]')
  var streakEl = card.querySelector('[data-role="streak"]')
  var titleEl = card.querySelector('[data-field="title"]')
  var kickerEl = card.querySelector('[data-field="kicker"]')

  var records = []

  function isZh() { return sc ? sc.isZh() : true }

  function isoOf(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  }

  function weeksCount() {
    var props = (widget && widget.props) || {}
    var w = Number(props.weeks)
    return Number.isInteger(w) && w >= 8 && w <= 24 ? w : 16
  }

  function bucketCounts(list) {
    var map = new Map()
    for (var i = 0; i < list.length; i += 1) {
      var rec = list[i]
      if (!rec || typeof rec !== 'object' || rec.deletedAt) continue
      var dates = new Set()
      if (typeof rec.createdAt === 'string' && rec.createdAt.length >= 10) dates.add(rec.createdAt.slice(0, 10))
      if (typeof rec.updatedAt === 'string' && rec.updatedAt.length >= 10) dates.add(rec.updatedAt.slice(0, 10))
      dates.forEach(function (d) { map.set(d, (map.get(d) || 0) + 1) })
    }
    return map
  }

  function levelOf(count) {
    if (count <= 0) return 0
    if (count === 1) return 1
    if (count <= 3) return 2
    if (count <= 6) return 3
    return 4
  }

  function layoutCells(cols) {
    var rect = wrap.getBoundingClientRect()
    var w = Math.max(120, rect.width)
    var h = Math.max(64, rect.height)
    var gap = w < 260 ? 2 : 3
    var byW = Math.floor((w - (cols - 1) * gap) / cols)
    var byH = Math.floor((h - 6 * gap) / 7)
    var cell = Math.max(6, Math.min(16, byW, byH))
    grid.style.setProperty('--rh-cols', String(cols))
    grid.style.setProperty('--rh-cell', cell + 'px')
    grid.style.setProperty('--rh-gap', gap + 'px')
  }

  function render() {
    var zh = isZh()
    var props = (widget && widget.props) || {}
    var cols = weeksCount()
    titleEl.textContent = (typeof props.title === 'string' && props.title.trim()) || (zh ? '科研活跃' : 'Research activity')
    var kicker = typeof props.kicker === 'string' ? props.kicker.trim() : ''
    kickerEl.textContent = kicker
    kickerEl.hidden = !kicker
    rangeEl.textContent = zh ? ('近 ' + cols + ' 周动态') : ('Last ' + cols + 'w updates')
    card.querySelector('[data-role="less"]').textContent = zh ? '少' : 'Less'
    card.querySelector('[data-role="more"]').textContent = zh ? '多' : 'More'

    var counts = bucketCounts(records)
    var today = new Date()
    today.setHours(0, 0, 0, 0)
    var todayIso = isoOf(today)
    var totalDays = cols * 7
    var endOffset = (today.getDay() + 6) % 7
    var start = new Date(today.getTime())
    start.setDate(start.getDate() - (totalDays - 1) + (6 - endOffset))
    var windowStart = new Date(today.getTime())
    windowStart.setDate(windowStart.getDate() - (totalDays - 1))

    var sum = 0
    var streak = 0
    for (var s = 0; s < totalDays; s += 1) {
      var probe = new Date(today.getTime())
      probe.setDate(probe.getDate() - s)
      if ((counts.get(isoOf(probe)) || 0) > 0) streak += 1
      else break
    }

    layoutCells(cols)
    grid.textContent = ''
    for (var idx = 0; idx < totalDays; idx += 1) {
      var d = new Date(windowStart.getTime())
      d.setDate(windowStart.getDate() + idx)
      var key = isoOf(d)
      var c = counts.get(key) || 0
      sum += c
      var cell = document.createElement('span')
      cell.className = 'rh__cell'
      cell.dataset.level = String(levelOf(c))
      cell.dataset.date = key
      cell.dataset.count = String(c)
      if (key === todayIso) cell.dataset.today = 'true'
      grid.appendChild(cell)
    }
    totalEl.textContent = String(sum)
    streakEl.textContent = streak > 0
      ? (zh ? ('连续 ' + streak + ' 天') : (streak + 'd streak'))
      : (zh ? '今日待记录' : 'No activity today')
  }

  grid.addEventListener('pointerover', function (event) {
    var cell = event.target && event.target.closest ? event.target.closest('.rh__cell') : null
    if (!cell) return
    var zh = isZh()
    var count = Number(cell.dataset.count || 0)
    tip.textContent = cell.dataset.date + ' · ' + (zh ? (count + ' 条科研动态') : (count + ' updates'))
    var cardRect = card.getBoundingClientRect()
    var cellRect = cell.getBoundingClientRect()
    var left = Math.max(8, Math.min(cardRect.width - 150, cellRect.left - cardRect.left))
    var top = Math.max(8, cellRect.top - cardRect.top - 28)
    tip.style.left = left + 'px'
    tip.style.top = top + 'px'
    tip.dataset.open = 'true'
  })

  grid.addEventListener('pointerleave', function () {
    delete tip.dataset.open
  })

  new ResizeObserver(function () { layoutCells(weeksCount()) }).observe(wrap)

  if (widget) widget.onProps(render)
  if (sc) {
    sc.bindRecords({
      onRecords: function (list) {
        records = list
        render()
      },
      onError: function () { render() },
    })
  } else {
    render()
  }
})()

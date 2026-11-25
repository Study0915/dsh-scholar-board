;(function () {
  'use strict'
  if (typeof document === 'undefined') return
  var table = document.querySelector('[data-role="metrics-body"]')
  var select = document.querySelector('[data-role="metric-focus"]')
  var label = document.querySelector('[data-role="metric-focus-label"]')
  if (table === null || select === null || label === null) return
  var preference = null

  function filterRows() {
    Array.from(table.rows).forEach(function (row, index) {
      row.hidden = select.selectedIndex > 0 && select.selectedIndex !== index + 1
    })
  }

  function refreshChoices() {
    var zh = (window.widget?.lang || navigator.language).toLowerCase().startsWith('zh')
    label.textContent = zh ? '显示指标' : 'Show metric'
    select.replaceChildren(new Option(zh ? '全部指标' : 'All metrics', 'all'))
    Array.from(table.rows).forEach(function (row, index) {
      // 指标名已经由比较表写进表头，口径状态另有节点。
      var name = row.cells[0]?.firstChild?.textContent ?? ''
      select.add(new Option(name, String(index)))
    })
    var previousIndex = Array.from(select.options).findIndex(function (option) { return option.textContent === preference })
    if (preference === false || previousIndex > 0) select.selectedIndex = Math.max(0, previousIndex)
    else if (select.options.length > 1) select.selectedIndex = 1
    select.disabled = select.options.length === 1
    filterRows()
  }

  select.addEventListener('change', function () {
    preference = select.selectedIndex === 0 ? false : select.selectedOptions[0].textContent
    filterRows()
  })
  new MutationObserver(refreshChoices).observe(table, { childList: true })
  refreshChoices()
})()

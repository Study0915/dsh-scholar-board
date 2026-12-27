import type { TemplateField, TemplateSnapshot } from '@dsh-scholar-board/contracts'
import { TEMPLATE_FIELD_GROUPS, TEMPLATE_FIELD_TYPES, TEMPLATE_LIMITS } from '@dsh-scholar-board/contracts'
import { isRecord } from '../guards'
import { fail, textOf, titleOf } from './fields'

/**
 * 一个模板字段：键在模板里唯一，类型与位置都只认列出的值。
 *
 * @param value - 外来值。
 * @param at - 出错时指人。
 * @returns 归一后的字段。
 */
function templateFieldOf(value: unknown, at: string): TemplateField {
  if (!isRecord(value)) fail(`${at} 要写成 { key, label, type, group }`)
  const length = (text: string): number => [...text].length
  const key = textOf(value.key, `${at}.key`)
  if (key === null || length(key) > TEMPLATE_LIMITS.keyLength) fail(`${at}.key 不合法`)
  const label = titleOf(value.label, `${at}.label`)
  if (length(label) > TEMPLATE_LIMITS.labelLength) fail(`${at}.label 最多 ${String(TEMPLATE_LIMITS.labelLength)} 个字符`)
  if (!TEMPLATE_FIELD_TYPES.includes(value.type as TemplateField['type'])) fail(`${at}.type 只能是 ${TEMPLATE_FIELD_TYPES.join('、')}`)
  if (!TEMPLATE_FIELD_GROUPS.includes(value.group as TemplateField['group'])) fail(`${at}.group 只能是 ${TEMPLATE_FIELD_GROUPS.join('、')}`)
  const out: TemplateField = { key, label, type: value.type as TemplateField['type'], group: value.group as TemplateField['group'] }
  if (value.unit !== undefined) {
    const unit = textOf(value.unit, `${at}.unit`)
    if (unit !== null) {
      if (length(unit) > TEMPLATE_LIMITS.unitLength) fail(`${at}.unit 最多 ${String(TEMPLATE_LIMITS.unitLength)} 个字符`)
      out.unit = unit
    }
  }
  for (const part of ['note', 'when'] as const) {
    if (value[part] === undefined) continue
    const text = textOf(value[part], `${at}.${part}`)
    if (text === null) continue
    if (length(text) > TEMPLATE_LIMITS.noteLength) fail(`${at}.${part} 最多 ${String(TEMPLATE_LIMITS.noteLength)} 个字符`)
    out[part] = text
  }
  if (value.options !== undefined) {
    if (!Array.isArray(value.options)) fail(`${at}.options 要是数组`)
    if (value.options.length > TEMPLATE_LIMITS.options) fail(`${at}.options 最多 ${String(TEMPLATE_LIMITS.options)} 项`)
    const options: string[] = []
    for (const option of value.options) {
      const text = titleOf(option, `${at}.options`)
      if (length(text) > TEMPLATE_LIMITS.optionLength) fail(`${at}.options 的选项太长`)
      if (!options.includes(text)) options.push(text)
    }
    if (options.length > 0) out.options = options
  }
  return out
}

/**
 * 一组模板字段；键在模板里唯一。
 *
 * @param value - 外来值。
 * @returns 字段数组；`null` 表示清除。
 */
export function templateFieldsOf(value: unknown): TemplateField[] | null {
  if (value === null) return null
  if (!Array.isArray(value)) fail('fields 要是数组')
  if (value.length > TEMPLATE_LIMITS.fields) fail(`fields 最多 ${String(TEMPLATE_LIMITS.fields)} 项`)
  const seen = new Set<string>()
  return value.map((entry, index) => {
    const field = templateFieldOf(entry, `fields[${String(index)}]`)
    if (seen.has(field.key)) fail('fields 的 key 重复')
    seen.add(field.key)
    return field
  })
}

/**
 * 记录引用的模板与当时的值；模板后来改动或删除都不影响这份快照。
 *
 * @param value - 外来值。
 * @returns 快照；`null` 表示清除。
 */
export function templateSnapshotOf(value: unknown): TemplateSnapshot | null {
  if (value === null) return null
  if (!isRecord(value)) fail('template 要写成 { id, version, values }')
  if (typeof value.id !== 'string' || value.id === '' || value.id.length > 64) fail('template.id 不合法')
  if (!Number.isInteger(value.version) || (value.version as number) < 1) fail('template.version 要是正整数')
  if (!Array.isArray(value.values)) fail('template.values 要是数组')
  if (value.values.length > TEMPLATE_LIMITS.values) fail(`template.values 最多 ${String(TEMPLATE_LIMITS.values)} 项`)
  const seen = new Set<string>()
  const values = value.values.map((entry, index) => {
    const at = `template.values[${String(index)}]`
    if (!isRecord(entry)) fail(`${at} 要写成 { key, label, value }`)
    if (typeof entry.key !== 'string' || entry.key === '' || entry.key.length > TEMPLATE_LIMITS.keyLength) fail(`${at}.key 不合法`)
    if (seen.has(entry.key)) fail('template.values 的 key 重复')
    seen.add(entry.key)
    const label = titleOf(entry.label, `${at}.label`)
    if ([...label].length > TEMPLATE_LIMITS.labelLength) fail(`${at}.label 太长`)
    if (typeof entry.value !== 'string') fail(`${at}.value 要是文字`)
    if ([...entry.value].length > TEMPLATE_LIMITS.valueLength) fail(`${at}.value 太长`)
    return { key: entry.key, label, value: entry.value.trim() }
  })
  return { id: value.id, version: value.version as number, values }
}

import type { DomainRecord, StandardChange, StandardRecord, StandardSection } from '@dsh-scholar-board/contracts'
import { RECORDS_LIMITS } from '@dsh-scholar-board/contracts'
import { boundedTextOf, calendarDateOf, fail, idItemsOf, idOf, urlOf } from './fields'

function required(value: unknown, field: string, limit: number): string {
  return boundedTextOf(value, field, limit) ?? fail(`${field} 不能为空`)
}

function sectionsOf(value: unknown): StandardSection[] | null {
  const rows = idItemsOf(value, 'sections', RECORDS_LIMITS.standardItems, '条款对象')
  if (rows === null) return null
  return rows.map((row, index) => {
    const at = `第 ${index + 1} 条条款`
    const entry: StandardSection = {
      id: row.id as string,
      location: required(row.location, `${at}的位置`, RECORDS_LIMITS.locationLength),
    }
    for (const key of ['understanding', 'design', 'question'] as const) {
      const text = boundedTextOf(row[key], `${at}.${key}`, RECORDS_LIMITS.standardText)
      if (text !== null) entry[key] = text
    }
    for (const key of ['projectId', 'requirementId', 'deliverableId', 'researchId', 'runId'] as const) {
      const id = idOf(row[key] ?? null, `${at}.${key}`)
      if (id !== null) entry[key] = id
    }
    if (!entry.projectId && (entry.requirementId || entry.deliverableId)) fail(`${at}关联需求或交付物前需选择项目`)
    return entry
  })
}

function changesOf(value: unknown): StandardChange[] | null {
  const rows = idItemsOf(value, 'changes', RECORDS_LIMITS.standardItems, '变更请求对象')
  if (rows === null) return null
  return rows.map((row, index) => {
    const at = `第 ${index + 1} 条变更请求`
    const entry: StandardChange = {
      id: row.id as string,
      number: required(row.number, `${at}的编号`, RECORDS_LIMITS.standardIdentifierLength),
    }
    for (const key of ['summary', 'impact'] as const) {
      const text = boundedTextOf(row[key], `${at}.${key}`, RECORDS_LIMITS.standardText)
      if (text !== null) entry[key] = text
    }
    const url = urlOf(row.url ?? null, `${at}的来源`)
    if (url !== null) entry.url = url
    return entry
  })
}

export function standardFieldsOf(input: Record<string, unknown>, mode: 'create' | 'update'): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const { standardIdentifierLength, versionLength } = RECORDS_LIMITS
  if (mode === 'create' || input.organization !== undefined) out.organization = required(input.organization, '组织', standardIdentifierLength)
  if (mode === 'create' || input.number !== undefined) out.number = required(input.number, '规范编号', standardIdentifierLength)
  if (mode === 'create' || input.version !== undefined) out.version = required(input.version, '版本号', versionLength)
  if (input.release !== undefined) out.release = boundedTextOf(input.release, 'Release', versionLength)
  for (const key of ['publishedAt', 'checkedAt'] as const) {
    const value = input[key]
    if (value !== undefined) out[key] = value === null ? null : calendarDateOf(value, key === 'publishedAt' ? '发布' : '核查')
  }
  if (input.previousId !== undefined) out.previousId = idOf(input.previousId, '前版 id')
  if (input.sections !== undefined) out.sections = sectionsOf(input.sections)
  if (input.changes !== undefined) out.changes = changesOf(input.changes)
  return out
}

/** 编辑同一条记录时保留其引用方采用的版本。 */
export function assertSameStandard(current: StandardRecord, next: StandardRecord): void {
  if (current.organization !== next.organization || current.number !== next.number ||
    current.release !== next.release || current.version !== next.version) {
    fail('已保存的标准不能更改组织、编号、Release 或版本号，请登记新版')
  }
}

/** 前版可以缺失，已知的前版必须能追溯到同一规范的其他版本。 */
export function assertStandardHistory(changed: DomainRecord[], existing: DomainRecord[] = []): void {
  if (!changed.some(row => row.kind === 'standard' && row.previousId)) return
  const index = new Map([...existing, ...changed].map(row => [row.id, row]))
  const checked = new Set<string>()
  for (const row of changed) {
    if (row.kind !== 'standard') continue
    const path = new Set<string>()
    let current = row
    while (current.previousId && !checked.has(current.id)) {
      if (path.has(current.id)) fail('前版引用不能形成循环')
      path.add(current.id)
      const previous = index.get(current.previousId)
      if (!previous) break
      if (previous.kind !== 'standard' || previous.organization !== current.organization || previous.number !== current.number) {
        fail('前版和新版的组织、规范编号应相同')
      }
      if (previous.release === current.release && previous.version === current.version) fail('与前版重复，请修改 Release 或版本号')
      current = previous
    }
    for (const id of path) checked.add(id)
  }
}

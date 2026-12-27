/**
 * 记录抽屉打开请求契约（D7、D36）：所有内置与用户组件通过公开能力
 * `widget-board:records.open` 打开或编辑共享领域记录。
 *
 * 兼容只传 `{ kind, id }` 的旧调用（默认 `mode: 'view'`）；新调用可指定
 * `mode: 'view' | 'edit' | 'create'`、默认分页 `tab` 与新建预填 `prefill`。
 */
import type { RecordKind } from './records'
import { RECORD_KINDS } from './records'

/** 记录抽屉的三种模式：只读查看、编辑已有记录、新建记录。 */
export type RecordOpenMode = 'view' | 'edit' | 'create'

/** `widget-board:records.open` 的公开入参形状。 */
export interface RecordOpenRequest {
  kind: RecordKind
  id?: string
  mode: RecordOpenMode
  tab?: string
  prefill?: Record<string, unknown>
}

const MODES = new Set<string>(['view', 'edit', 'create'])
const ALLOWED_KEYS = new Set<string>(['kind', 'id', 'mode', 'tab', 'prefill'])

/**
 * 校验并规范化 `widget-board:records.open` 的入参。
 *
 * @param value - 卡片递来的原始参数。
 * @returns 规范化后的请求。
 * @throws {Error} 字段缺失、未知键或值不合法。
 */
export function parseRecordOpenRequest(value: unknown): RecordOpenRequest {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('记录地址不合法')
  }
  const raw = value as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) throw new Error('记录地址不合法')
  }
  if (!RECORD_KINDS.includes(raw.kind as RecordKind)) {
    throw new Error('记录地址不合法')
  }
  const kind = raw.kind as RecordKind
  const modeRaw = raw.mode === undefined ? 'view' : raw.mode
  if (typeof modeRaw !== 'string' || !MODES.has(modeRaw)) {
    throw new Error('记录打开模式不合法')
  }
  const mode = modeRaw as RecordOpenMode
  let id: string | undefined
  if (mode === 'create') {
    if (raw.id !== undefined) throw new Error('新建模式不能指定记录 id')
  } else {
    if (typeof raw.id !== 'string' || raw.id === '' || raw.id.length > 64) {
      throw new Error('记录地址不合法')
    }
    id = raw.id
  }
  let tab: string | undefined
  if (raw.tab !== undefined) {
    if (typeof raw.tab !== 'string' || raw.tab.length > 40) throw new Error('抽屉标签不合法')
    tab = raw.tab
  }
  let prefill: Record<string, unknown> | undefined
  if (raw.prefill !== undefined) {
    if (raw.prefill === null || typeof raw.prefill !== 'object' || Array.isArray(raw.prefill)) {
      throw new Error('预填数据不合法')
    }
    prefill = raw.prefill as Record<string, unknown>
  }
  return {
    kind,
    mode,
    ...(id === undefined ? {} : { id }),
    ...(tab === undefined ? {} : { tab }),
    ...(prefill === undefined ? {} : { prefill }),
  }
}

/** 读出期限对象或 ISO 串的 YYYY-MM-DD 本地日期部分。 */
export function dueDateString(due: unknown): string {
  if (typeof due === 'string') return due.length >= 10 ? due.slice(0, 10) : ''
  if (due === null || typeof due !== 'object') return ''
  const item = due as { kind?: unknown, date?: unknown, at?: unknown }
  if (item.kind === 'date' && typeof item.date === 'string') return item.date
  if (item.kind === 'instant' && typeof item.at === 'string') return item.at.slice(0, 10)
  return ''
}

/** 今天的本地日期字符串 YYYY-MM-DD。 */
export function todayLocalIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 旧会议按原始非空行临时编号。宿主在下次编辑时保留未变动的条目标识。 */
export function meetingFeedback(text = '', keys: readonly string[] = []): { id: string, text: string }[] {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    .map((line, index) => ({ id: keys[index] ?? 'line-' + String(index), text: line }))
}

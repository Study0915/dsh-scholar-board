/**
 * 科研只读检索工具（`scholar_records_read`，D9、D36）：在 DSH 会话里按类型、ID 或关键词读取用户选定的共享领域记录。
 *
 * 声明 `environment: 'independent'` 与 `isConcurrencySafe: () => true`，可与其他只读工具并行运行且不绑定远端主机。
 */
import type { DomainRecord, RecordKind, WidgetToolSpec } from '@dsh-scholar-board/contracts'
import { RECORD_KINDS, SCHOLAR_TOOL_NAMES, ToolRefusal } from '@dsh-scholar-board/contracts'
import { isRecord } from '../guards'
import type { ToolContext } from './index'

function compactRecord(record: DomainRecord): Record<string, unknown> {
  const rec = record as unknown as Record<string, unknown>
  const out: Record<string, unknown> = {
    id: record.id,
    kind: record.kind,
    revision: record.revision,
    title: record.title,
    updatedAt: record.updatedAt,
  }
  if (record.archived) out.archived = true
  if (record.deletedAt) out.deletedAt = record.deletedAt
  if (record.kind === 'standard') {
    for (const key of ['organization', 'number', 'release', 'version', 'publishedAt', 'checkedAt'] as const) {
      if (record[key] !== undefined) out[key] = record[key]
    }
  }
  if (record.kind === 'literature' && record.url) {
    // 分享链接可能带登录信息、签名参数或片段令牌。原始地址只保留在记录库。
    const url = new URL(record.url)
    out.url = url.origin + url.pathname
  }
  for (const key of ['stage', 'status', 'authors', 'venue', 'year', 'doi', 'arxivId', 'due', 'date', 'target', 'summary', 'understanding', 'questions', 'hypothesis', 'related']) {
    if (rec[key] !== undefined && rec[key] !== '') out[key] = rec[key]
  }
  return out
}

export function scholarReadTool(context: ToolContext): WidgetToolSpec {
  return {
    name: SCHOLAR_TOOL_NAMES.read,
    description: '按用户指定的类型、记录 ID 或关键词读取科研记录，至少提供一项筛选条件。返回 id、kind、revision 与核心字段。提出修改建议前先调用本工具获取最新 revision。',
    environment: 'independent',
    isConcurrencySafe: () => true,
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        kind: { type: 'string', enum: [...RECORD_KINDS], description: '按记录类型筛选' },
        ids: { type: 'array', items: { type: 'string', pattern: '\\S' }, minItems: 1, maxItems: 50, description: '指定记录 ID 列表' },
        search: { type: 'string', pattern: '\\S', maxLength: 120, description: '按标题或正文关键词筛选' },
        includeArchived: { type: 'boolean', description: '是否包含已归档记录' },
        includeTrashed: { type: 'boolean', description: '是否包含回收站记录' },
        offset: { type: 'integer', minimum: 0, description: '分页偏移' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: '单次最多返回条数，默认 20' },
      },
    },
    async execute(args) {
      const input = isRecord(args) ? args : {}
      const kind = input.kind
      if (kind !== undefined && (typeof kind !== 'string' || !RECORD_KINDS.includes(kind as RecordKind))) {
        throw new ToolRefusal(`不支持的记录类型：${String(kind)}`)
      }
      const { ids, search } = input
      if (ids !== undefined && (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || ids.some(id => typeof id !== 'string' || !id.trim()))) {
        throw new ToolRefusal('请提供 1 至 50 个有效的记录 ID')
      }
      if (search !== undefined && (typeof search !== 'string' || !search.trim() || search.length > 120)) {
        throw new ToolRefusal('请提供 1 至 120 个字符的检索词')
      }
      if (kind === undefined && ids === undefined && search === undefined) throw new ToolRefusal('请指定记录类型、ID 或检索词')
      const offset = typeof input.offset === 'number' && Number.isInteger(input.offset) && input.offset >= 0 ? input.offset : 0
      const limit = typeof input.limit === 'number' && Number.isInteger(input.limit) && input.limit >= 1
        ? Math.min(input.limit, 50)
        : 20

      const view = context.route.recordStore.view({
        ...(kind === undefined ? {} : { kind: kind as RecordKind }),
        ...(ids === undefined ? {} : { ids }),
        ...(search === undefined ? {} : { search }),
        includeArchived: input.includeArchived === true,
        includeTrashed: input.includeTrashed === true,
        offset,
      })
      const records = view.records.slice(0, limit).map(compactRecord)
      return {
        total: view.total,
        returned: records.length,
        truncated: view.total > offset + records.length,
        records,
      }
    },
    render(value) {
      const out = value as { total: number, returned: number, truncated: boolean, records: Record<string, unknown>[] }
      const header = `共匹配 ${String(out.total)} 条记录，本次返回 ${String(out.returned)} 条${out.truncated ? '（还有更多，可用 offset 续读）' : ''}。`
      return [{ type: 'text', text: `${header}\n${JSON.stringify(out.records, null, 2)}` }]
    },
  }
}

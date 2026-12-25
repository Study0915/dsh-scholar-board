/**
 * 领域记录的导出与导入路由（D36）：记录与看板布局分开备份。
 *
 * 导出回一个 gzip 的 `.dshrecords`；导入先预览条数与分布，确认之后整包一次写入。三条路由都只做
 * HTTP 适配，格式校验、id 重映射与容量判断在 `exchange.ts` 与记录存储里。
 */
import type { ProposalStatus, RecordKind } from '@dsh-scholar-board/contracts'
import { RECORD_KINDS } from '@dsh-scholar-board/contracts'
import { isRecord } from '../guards'
import { readBody, readJson } from '../body'
import { Refusal } from '../refusal'
import { json } from '../response'
import type { Route } from '../routes'
import { exportFileName, exportRecords, importRecords, previewRecords } from './exchange'
import type { ExportScope } from './exchange'
import { buildIcs, previewIcs } from './ics'
import type { ProposalStore } from './proposals'
import type { ShowcaseStore } from './showcase'
import type { RecordsStore } from './store'

/** 导出请求体很小：只有勾选范围。 */
const EXPORT_BODY_LIMIT = 4 * 1024

/** 导入包的上限；解压后的上限在 exchange 里另有一道。 */
export const IMPORT_PACKAGE_LIMIT = 32 * 1024 * 1024

const PROPOSAL_STATUSES: readonly ProposalStatus[] = ['pending', 'applied', 'partial', 'dismissed']

/**
 * 读导出范围：默认只含活跃记录。
 *
 * @param value - 请求体。
 * @returns 归一后的范围。
 */
function kindsOf(body: Record<string, unknown>): RecordKind[] | undefined {
  if (!Array.isArray(body.kinds)) return undefined
  const list = body.kinds.filter((kind): kind is RecordKind => typeof kind === 'string' && RECORD_KINDS.includes(kind as RecordKind))
  return list.length === 0 ? undefined : list
}

function scopeOf(value: unknown): ExportScope {
  const body = isRecord(value) ? value : {}
  const kinds = kindsOf(body)
  return {
    includeArchived: body.includeArchived === true,
    includeTrashed: body.includeTrashed === true,
    ...(kinds === undefined ? {} : { kinds }),
  }
}

function icsOptionsOf(value: unknown): { kinds?: readonly RecordKind[], includeFinished?: boolean } {
  const body = isRecord(value) ? value : {}
  const kinds = kindsOf(body)
  return {
    includeFinished: body.includeFinished === true,
    ...(kinds === undefined ? {} : { kinds }),
  }
}

/**
 * 记录导出、导入、日历 ICS 与科研建议路由。
 *
 * @param store - 记录存储。
 * @param proposalStore - 科研建议存储（可选）。
 * @returns 路由表。
 */
export function recordsRoutes(store: RecordsStore, proposalStore?: ProposalStore, showcaseStore?: ShowcaseStore): Route[] {
  return [
    {
      method: 'POST',
      pattern: /^\/records\/export$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, request, response) {
        const scope = scopeOf(await readJson(request, EXPORT_BODY_LIMIT))
        const now = Date.now()
        const bytes = exportRecords(store, scope, now)
        response.writeHead(200, {
          'content-type': 'application/gzip',
          'content-disposition': `attachment; filename="${exportFileName(now)}"`,
          'content-length': String(bytes.length),
          'cache-control': 'no-store',
        })
        response.end(bytes)
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/import\/preview$/,
      limit: IMPORT_PACKAGE_LIMIT,
      async handle(_context, request, response) {
        json(response, 200, previewRecords(await readBody(request, IMPORT_PACKAGE_LIMIT)))
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/import$/,
      limit: IMPORT_PACKAGE_LIMIT,
      async handle(_context, request, response) {
        const bytes = await readBody(request, IMPORT_PACKAGE_LIMIT)
        if (bytes.length === 0) throw new Refusal(400, '导入请求里没有文件内容')
        json(response, 200, { imported: await importRecords(store, bytes, Date.now()) })
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/calendar\.ics\/preview$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, request, response) {
        const options = icsOptionsOf(await readJson(request, EXPORT_BODY_LIMIT))
        json(response, 200, previewIcs(store, options))
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/calendar\.ics$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, request, response) {
        const options = icsOptionsOf(await readJson(request, EXPORT_BODY_LIMIT))
        const bytes = Buffer.from(buildIcs(store, options), 'utf8')
        response.writeHead(200, {
          'content-type': 'text/calendar; charset=utf-8',
          'content-disposition': 'attachment; filename="dsh-scholar-calendar.ics"',
          'content-length': String(bytes.length),
          'cache-control': 'no-store',
        })
        response.end(bytes)
      },
    },
    {
      method: 'GET',
      pattern: /^\/records\/proposals$/,
      limit: 0,
      async handle(_context, request, response) {
        if (!proposalStore) {
          json(response, 200, { proposals: [] })
          return
        }
        const url = new URL(request.url ?? '/', 'http://board.invalid')
        const statusParam = url.searchParams.get('status')
        const status = statusParam !== null && PROPOSAL_STATUSES.includes(statusParam as ProposalStatus)
          ? (statusParam as ProposalStatus)
          : undefined
        json(response, 200, { proposals: proposalStore.list(status) })
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/proposals\/([^/]+)\/apply$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, request, response, match) {
        if (!proposalStore) throw new Refusal(503, '科研建议存储未启用')
        const id = decodeURIComponent(match[1])
        const body = await readJson(request, EXPORT_BODY_LIMIT)
        const selected = isRecord(body) && Array.isArray(body.selectedIndices)
          ? body.selectedIndices.filter((i): i is number => typeof i === 'number' && Number.isInteger(i) && i >= 0)
          : undefined
        const proposal = await proposalStore.apply(id, selected)
        json(response, 200, { proposal })
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/proposals\/([^/]+)\/dismiss$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, _request, response, match) {
        if (!proposalStore) throw new Refusal(503, '科研建议存储未启用')
        const id = decodeURIComponent(match[1])
        const proposal = await proposalStore.dismiss(id)
        json(response, 200, { proposal })
      },
    },
    {
      method: 'GET',
      pattern: /^\/records\/showcase$/,
      limit: 0,
      async handle(_context, _request, response) {
        json(response, 200, { count: showcaseStore ? showcaseStore.count() : 0 })
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/showcase\/load$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, _request, response) {
        if (!showcaseStore) throw new Refusal(503, '示例数据存储未启用')
        json(response, 200, await showcaseStore.load())
      },
    },
    {
      method: 'POST',
      pattern: /^\/records\/showcase\/clear$/,
      limit: EXPORT_BODY_LIMIT,
      async handle(_context, _request, response) {
        if (!showcaseStore) throw new Refusal(503, '示例数据存储未启用')
        json(response, 200, await showcaseStore.clear())
      },
    },
  ]
}

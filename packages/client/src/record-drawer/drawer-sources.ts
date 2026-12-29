import { useEffect, useState } from 'react'
import type { DomainRecord, RecordQuery, RecordsView } from '@dsh-scholar-board/contracts'
import { RECORDS_PAGE, RECORDS_PROVIDER, RECORDS_READ_CAPABILITY } from '@dsh-scholar-board/contracts'
import { callInstanceCapability } from '../snapshot'
import { recordCaption } from './types'

export async function readRecords(caller: string, query: RecordQuery, signal?: AbortSignal): Promise<RecordsView> {
  return await callInstanceCapability(caller, RECORDS_PROVIDER + ':' + RECORDS_READ_CAPABILITY, query, signal) as RecordsView
}

/** 多个条款可能关联超过一页的记录。请求按 id 条数分组，响应再按字节预算分页。 */
export async function readSources(caller: string, ids: string[], signal: AbortSignal): Promise<DomainRecord[]> {
  const keys = [...new Set(ids)]
  const records: DomainRecord[] = []
  for (let i = 0; i < keys.length; i += RECORDS_PAGE.max) {
    const query = { ids: keys.slice(i, i + RECORDS_PAGE.max), includeArchived: true, includeTrashed: true }
    let offset: number | undefined = 0
    while (offset !== undefined) {
      const page = await readRecords(caller, { ...query, offset }, signal)
      records.push(...page.records)
      if (page.nextOffset !== undefined && page.nextOffset <= offset) throw new Error('分页没有前进')
      offset = page.nextOffset
    }
  }
  return records
}

export function useSources(caller: string, ids: string[], refresh: number) {
  const key = JSON.stringify(ids)
  const [result, setResult] = useState<{ key: string, refresh: number, rows?: DomainRecord[] }>()
  useEffect(() => {
    if (key === '[]') return
    const controller = new AbortController()
    void readSources(caller, JSON.parse(key) as string[], controller.signal).then(rows => {
      if (!controller.signal.aborted) setResult({ key, refresh, rows })
    }, () => {
      if (!controller.signal.aborted) setResult({ key, refresh })
    })
    return () => controller.abort()
  }, [caller, key, refresh])
  const current = result?.key === key && result.refresh === refresh
  const resolved = new Map<string, DomainRecord>()
  if (current) for (const row of result.rows ?? []) resolved.set(row.kind + ':' + row.id, row)
  return { resolved, resolving: ids.length > 0 && !current, resolveFailed: current && !result.rows }
}

export function sourceCaption(row: DomainRecord, zh: boolean): string {
  const badge = row.deletedAt ? (zh ? ' · 回收站' : ' · Trash') : row.archived ? (zh ? ' · 已归档' : ' · Archived') : ''
  return recordCaption(row) + badge
}

/**
 * 日历 `.ics` 预览与下载辅助：供设置页「记录备份」与公开客户端能力 `widget-board:records.exportIcs` 复用。
 */
import type { RecordKind } from '@dsh-scholar-board/contracts'

export interface IcsExportOptions {
  kinds?: readonly RecordKind[]
  includeFinished?: boolean
}

export interface IcsPreviewResult {
  total: number
  byKind: Partial<Record<RecordKind, number>>
  firstDate?: string
  lastDate?: string
}

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => null) as { error?: unknown } | null
  return new Error(typeof body?.error === 'string' && body.error !== '' ? body.error : fallback)
}

export async function previewCalendarIcs(options: IcsExportOptions = {}, signal?: AbortSignal): Promise<IcsPreviewResult> {
  const response = await fetch('api/widget-board/records/calendar.ics/preview', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(options),
    signal,
  })
  if (!response.ok) throw await readError(response, '日历预览失败')
  return await response.json() as IcsPreviewResult
}

export async function downloadCalendarIcs(options: IcsExportOptions = {}, signal?: AbortSignal): Promise<{ name: string }> {
  const response = await fetch('api/widget-board/records/calendar.ics', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(options),
    signal,
  })
  if (!response.ok) throw await readError(response, '导出日历失败')
  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') ?? ''
  const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'dsh-scholar-calendar.ics'
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  return { name }
}

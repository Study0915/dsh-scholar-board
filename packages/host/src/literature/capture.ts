/**
 * 文献智能收录能力（`literature.capture`）：单框识别 DOI / doi.org 链接 / arXiv ID 或链接 / BibTeX，
 * 查重（DOI → arXiv 主 ID → URL）后直接写入待读记录，或返回重复预览供人选择合并。
 *
 * 新建记录一律设为 `queued`（待读），不推断已理解或已完成。
 */
import * as bibtexParse from 'bibtex-parse'
import type { CapabilityRegistration, DomainRecord, InstanceFace, LiteratureRecord } from '@dsh-scholar-board/contracts'
import { WIDGET_BOARD_API_VERSION, arxivParts, normalizeArxivId, normalizeDoi } from '@dsh-scholar-board/contracts'
import type { FetchLike } from '../http'
import type { RecordsStore } from '../records/store'
import { createArxivLookup } from './arxiv'
import { LITERATURE_PROVIDER, doiLookupCapability } from './doi'

export const LITERATURE_CAPTURE_CAPABILITY = 'literature.capture'

export interface CaptureCandidate {
  title: string
  authors?: string
  venue?: string
  year?: number
  doi?: string
  arxivId?: string
  arxivVersion?: string
  url?: string
  format?: 'preprint' | 'published' | 'other'
}

export type CaptureInputKind = 'bibtex' | 'doi' | 'arxiv'

export type CaptureResult =
  | { status: 'created', source: CaptureInputKind, record: DomainRecord }
  | { status: 'parsed', source: CaptureInputKind, candidate: CaptureCandidate }
  | {
    status: 'duplicate'
    source: CaptureInputKind
    reason: 'doi' | 'arxiv' | 'url'
    existing: DomainRecord
    candidate: CaptureCandidate
    missingPatch: Record<string, unknown>
  }
  | { status: 'invalid' | 'not-found' | 'failed', reason: string }

function cleanBibValue(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}

function parseBibtexInput(input: string): CaptureCandidate | null {
  const parsed = bibtexParse.entries(input)
  const first = parsed[0] as Record<string, unknown> | undefined
  if (!first) return null
  const title = cleanBibValue(first.TITLE ?? first.title)
  if (!title) return null
  const rawAuthors = cleanBibValue(first.AUTHOR ?? first.author)
  const authors = rawAuthors ? rawAuthors.replace(/\s+and\s+/gi, ', ') : undefined
  const venue = cleanBibValue(first.JOURNAL ?? first.journal ?? first.BOOKTITLE ?? first.booktitle) || undefined
  const yearNum = Number.parseInt(cleanBibValue(first.YEAR ?? first.year), 10)
  const year = Number.isInteger(yearNum) && yearNum >= 1000 && yearNum <= 3000 ? yearNum : undefined
  const doi = normalizeDoi(cleanBibValue(first.DOI ?? first.doi)) ?? undefined
  const eprint = cleanBibValue(first.EPRINT ?? first.eprint)
  const arxiv = eprint ? arxivParts(eprint) : null
  const rawUrl = cleanBibValue(first.URL ?? first.url)
  const url = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : doi
      ? `https://doi.org/${doi}`
      : arxiv
        ? `https://arxiv.org/abs/${arxiv.id}${arxiv.version ?? ''}`
        : undefined
  const format: 'preprint' | 'published' | undefined = arxiv && (!venue || venue.toLowerCase() === 'arxiv')
    ? 'preprint'
    : venue
      ? 'published'
      : undefined
  return {
    title,
    ...(authors ? { authors } : {}),
    ...(venue ? { venue } : {}),
    ...(year === undefined ? {} : { year }),
    ...(doi ? { doi } : {}),
    ...(arxiv ? { arxivId: arxiv.id, ...(arxiv.version ? { arxivVersion: arxiv.version } : {}) } : {}),
    ...(url ? { url } : {}),
    ...(format ? { format } : {}),
  }
}

export function detectCaptureKind(raw: string): CaptureInputKind | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  if (/^@[a-z]+\s*\{/i.test(trimmed)) return 'bibtex'
  if (normalizeDoi(trimmed) !== null) return 'doi'
  if (arxivParts(trimmed) !== null) return 'arxiv'
  return null
}

function findDuplicate(store: RecordsStore, candidate: CaptureCandidate): { reason: 'doi' | 'arxiv' | 'url', existing: LiteratureRecord } | null {
  const all = store.snapshot({ kind: 'literature', includeArchived: true }) as LiteratureRecord[]
  const candDoi = normalizeDoi(candidate.doi)
  const candArxiv = normalizeArxivId(candidate.arxivId)
  const candUrl = candidate.url?.trim().replace(/v\d+$/i, '').toLowerCase() ?? ''

  if (candDoi) {
    const hit = all.find((r) => normalizeDoi(r.doi) === candDoi)
    if (hit) return { reason: 'doi', existing: hit }
  }
  if (candArxiv) {
    const hit = all.find((r) => normalizeArxivId(r.arxivId) === candArxiv)
    if (hit) return { reason: 'arxiv', existing: hit }
  }
  if (candUrl) {
    const hit = all.find((r) => (r.url?.trim().replace(/v\d+$/i, '').toLowerCase() ?? '') === candUrl)
    if (hit) return { reason: 'url', existing: hit }
  }
  return null
}

function missingFields(existing: LiteratureRecord, candidate: CaptureCandidate): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  if (!existing.authors && candidate.authors) patch.authors = candidate.authors
  if (!existing.venue && candidate.venue) patch.venue = candidate.venue
  if (!existing.year && candidate.year !== undefined) patch.year = candidate.year
  if (!existing.doi && candidate.doi) patch.doi = candidate.doi
  if (!existing.arxivId && candidate.arxivId) patch.arxivId = candidate.arxivId
  if (!existing.arxivVersion && candidate.arxivVersion) patch.arxivVersion = candidate.arxivVersion
  if (!existing.url && candidate.url) patch.url = candidate.url
  if (!existing.format && candidate.format) patch.format = candidate.format
  return patch
}

export function literatureCaptureCapability(
  store: RecordsStore,
  options: { fetch?: FetchLike, now?: () => number } = {},
): CapabilityRegistration {
  const arxivLookup = createArxivLookup(options)
  const doiCap = doiLookupCapability(options)

  return {
    apiVersion: WIDGET_BOARD_API_VERSION,
    provider: LITERATURE_PROVIDER,
    id: LITERATURE_CAPTURE_CAPABILITY,
    title: { zh: '文献智能收录', en: 'Smart literature capture' },
    description: {
      zh: '识别 DOI、arXiv ID/链接或 BibTeX，自动补全公开元数据并查重后存入待读。',
      en: 'Parses DOI, arXiv ID/URL, or BibTeX, fetches metadata, deduplicates, and adds as queued.',
    },
    input: {
      type: 'object',
      additionalProperties: false,
      required: ['input'],
      properties: {
        input: { type: 'string', minLength: 1, maxLength: 16_000 },
        dryRun: { type: 'boolean' },
      },
    },
    output: { type: 'object' },
    async call(instance: InstanceFace, args: unknown, signal: AbortSignal): Promise<CaptureResult> {
      const body = (args ?? {}) as { input?: unknown, dryRun?: unknown }
      const raw = typeof body.input === 'string' ? body.input.trim() : ''
      const source = detectCaptureKind(raw)
      if (source === null) {
        return { status: 'invalid', reason: '未识别为 DOI、arXiv ID/链接 或 BibTeX 条目' }
      }

      let candidate: CaptureCandidate | null = null
      if (source === 'bibtex') {
        try {
          candidate = parseBibtexInput(raw)
        } catch (error) {
          return { status: 'invalid', reason: `BibTeX 解析失败：${error instanceof Error ? error.message : String(error)}` }
        }
        if (!candidate) return { status: 'invalid', reason: 'BibTeX 中缺少标题字段' }
      } else if (source === 'doi') {
        const res = await doiCap.call(instance, { doi: raw }, signal) as {
          status: string
          reason?: string
          candidates?: Array<{ doi: string, title: string, authors: string[], year?: number, venue?: string, url: string }>
        }
        if (res.status === 'not-found') return { status: 'not-found', reason: 'Crossref 未找到该 DOI' }
        if (res.status === 'limited') return { status: 'failed', reason: 'Crossref 请求过于频繁，请稍后重试' }
        if (res.status !== 'ready' || !res.candidates?.[0]) {
          return { status: 'failed', reason: res.reason ?? 'Crossref 查询失败' }
        }
        const hit = res.candidates[0]
        candidate = {
          title: hit.title || hit.doi,
          ...(hit.authors.length > 0 ? { authors: hit.authors.join(', ') } : {}),
          ...(hit.venue ? { venue: hit.venue } : {}),
          ...(hit.year === undefined ? {} : { year: hit.year }),
          doi: hit.doi,
          ...(hit.url ? { url: hit.url } : {}),
          format: 'published',
        }
      } else {
        const res = await arxivLookup(raw, signal)
        if (res.status === 'not-found') return { status: 'not-found', reason: 'arXiv 未找到该编号' }
        if (res.status !== 'ready') return { status: 'failed', reason: res.reason }
        candidate = res.candidate
      }

      const dup = findDuplicate(store, candidate)
      if (dup) {
        return {
          status: 'duplicate',
          source,
          reason: dup.reason,
          existing: dup.existing,
          candidate,
          missingPatch: missingFields(dup.existing, candidate),
        }
      }

      if (body.dryRun === true) {
        return { status: 'parsed', source, candidate }
      }

      const created = await store.create(
        { kind: 'literature', ...candidate, stage: 'queued' },
        { widget: instance.widget, instance: instance.id },
      )
      return { status: 'created', source, record: created.record }
    },
  }
}

export function registerLiteratureCapture(
  sources: { registerCapability(capability: CapabilityRegistration): () => void },
  store: RecordsStore,
  options: { fetch?: FetchLike, now?: () => number } = {},
): () => void {
  return sources.registerCapability(literatureCaptureCapability(store, options))
}

/**
 * arXiv 单篇元数据查询：复用宿主 `readAtomBody`（fast-xml-parser）读取 `export.arxiv.org`。
 *
 * 只读公开元数据，10 分钟内按主 id 缓存，避免重复请求。
 */
import { arxivParts, normalizeDoi } from '@dsh-scholar-board/contracts'
import type { FetchLike } from '../http'
import { HTTP_TIMEOUT_MS, readAtomBody } from '../http'

export const ARXIV_CACHE_MS = 10 * 60_000
const ARXIV_API = 'https://export.arxiv.org/api/query?id_list='

export interface ArxivCandidate {
  arxivId: string
  arxivVersion?: string
  doi?: string
  title: string
  authors: string
  venue: string
  year?: number
  url: string
  format: 'preprint'
}

export type ArxivLookup =
  | { status: 'ready', candidate: ArxivCandidate }
  | { status: 'invalid', reason: string }
  | { status: 'not-found' }
  | { status: 'failed', reason: string }

function xmlText(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim()
  if (value !== null && typeof value === 'object' && typeof (value as Record<string, unknown>)['#text'] === 'string') {
    return String((value as Record<string, unknown>)['#text']).replace(/\s+/g, ' ').trim()
  }
  return ''
}

function yearOf(published: string): number | undefined {
  const match = /^(\d{4})/.exec(published)
  if (!match) return undefined
  const num = Number.parseInt(match[1], 10)
  return num >= 1000 && num <= 3000 ? num : undefined
}

export function createArxivLookup(options: { fetch?: FetchLike, now?: () => number } = {}): (raw: string, signal: AbortSignal) => Promise<ArxivLookup> {
  const fetchImpl = options.fetch ?? fetch
  const now = options.now ?? Date.now
  const cache = new Map<string, { at: number, value: ArxivLookup }>()

  return async function lookupArxiv(raw: string, signal: AbortSignal): Promise<ArxivLookup> {
    const parts = arxivParts(raw)
    if (parts === null) return { status: 'invalid', reason: 'arXiv ID 或链接格式不正确' }
    const cached = cache.get(parts.id)
    if (cached && now() - cached.at < ARXIV_CACHE_MS) return cached.value

    try {
      const timeout = AbortSignal.timeout(HTTP_TIMEOUT_MS)
      const response = await fetchImpl(`${ARXIV_API}${encodeURIComponent(parts.id)}`, {
        method: 'GET',
        headers: { accept: 'application/atom+xml', 'user-agent': 'dsh-scholar-board' },
        redirect: 'error',
        signal: AbortSignal.any([signal, timeout]),
      })
      if (!response.ok) return { status: 'failed', reason: `请求 export.arxiv.org 返回 ${String(response.status)}` }
      const parsed = await readAtomBody(response, 'export.arxiv.org') as { feed?: { entry?: unknown[] } }
      const entries = Array.isArray(parsed.feed?.entry) ? parsed.feed!.entry : []
      const entry = entries[0] as Record<string, unknown> | undefined
      if (!entry) return { status: 'not-found' }
      const title = xmlText(entry.title)
      if (!title || title.toLowerCase() === 'error') return { status: 'not-found' }
      const authorsRaw = Array.isArray(entry.author) ? entry.author : []
      const authors = authorsRaw
        .map((a) => (a && typeof a === 'object' ? xmlText((a as Record<string, unknown>).name) : ''))
        .filter(Boolean)
        .join(', ')
      const links = Array.isArray(entry.link) ? entry.link : []
      const alt = links.find((l) => l && typeof l === 'object' && (l as Record<string, unknown>)['@_rel'] === 'alternate') as Record<string, unknown> | undefined
      const href = typeof alt?.['@_href'] === 'string' && /^https?:\/\//i.test(alt['@_href'])
        ? alt['@_href'].replace(/^http:\/\//i, 'https://')
        : `https://arxiv.org/abs/${parts.id}${parts.version ?? ''}`
      const idParts = arxivParts(xmlText(entry.id)) ?? parts
      const doi = normalizeDoi(xmlText(entry['arxiv:doi'])) ?? undefined
      const year = yearOf(xmlText(entry.published))
      const value: ArxivLookup = {
        status: 'ready',
        candidate: {
          arxivId: idParts.id,
          ...(idParts.version ? { arxivVersion: idParts.version } : {}),
          ...(doi ? { doi } : {}),
          title,
          authors,
          venue: 'arXiv',
          ...(year === undefined ? {} : { year }),
          url: href,
          format: 'preprint',
        },
      }
      cache.set(parts.id, { at: now(), value })
      return value
    } catch (error) {
      return { status: 'failed', reason: error instanceof Error ? error.message : String(error) }
    }
  }
}

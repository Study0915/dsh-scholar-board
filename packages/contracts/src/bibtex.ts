/**
 * 确定性 BibTeX 生成（D7、D16）：把一条文献记录转为可复制的 `@article` / `@inproceedings` / `@misc`。
 *
 * 只输出记录里真实存在的字段，缺失年份、期刊或作者时不编造默认值。
 */
import { arxivIdOfUrl, doiOfUrl, normalizeArxivId, normalizeDoi } from './literature-identifiers'

export interface BibtexSource {
  title?: unknown
  authors?: unknown
  venue?: unknown
  year?: unknown
  doi?: unknown
  arxivId?: unknown
  arxivVersion?: unknown
  url?: unknown
  format?: unknown
}

function escapeBibtex(value: string): string {
  return value
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/\r?\n/g, ' ')
    .trim()
}

function firstAuthorSurname(authors: string): string {
  const first = authors.split(/,|;|\band\b/i)[0]?.trim() ?? ''
  if (first === '') return 'ref'
  const words = first.split(/\s+/).filter(Boolean)
  const last = words.at(-1) ?? 'ref'
  const ascii = last.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
  return ascii || 'ref'
}

function firstTitleWord(title: string): string {
  const match = title.match(/[A-Za-z0-9]{3,}/)
  return match ? match[0].toLowerCase() : 'paper'
}

function bibtexAuthors(raw: string): string {
  const parts = raw
    .split(/,|;|\band\b/i)
    .map((item) => item.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts.map(escapeBibtex).join(' and ') : escapeBibtex(raw)
}

function detectEntryType(venue: string, arxivId: string | null, format: string): 'article' | 'inproceedings' | 'misc' {
  const v = venue.toLowerCase()
  if (/(?:icassp|icml|neurips|iclr|cvpr|icc|globecom|infocom|ofc|ecoc|proc\.?|conference|symposium|workshop|cvpr|acl|emnlp|aaai)/.test(v)) {
    return 'inproceedings'
  }
  if (format === 'preprint' || (arxivId !== null && (v === '' || v === 'arxiv'))) {
    return 'misc'
  }
  if (v !== '') return 'article'
  return 'misc'
}

/**
 * 将文献记录格式化为稳定的 BibTeX 条目。
 *
 * @param record - 文献记录或候选元数据对象。
 * @returns BibTeX 文本。
 */
export function formatBibtex(record: BibtexSource): string {
  const title = typeof record.title === 'string' ? record.title.trim() : ''
  const authors = typeof record.authors === 'string' ? record.authors.trim() : ''
  const venue = typeof record.venue === 'string' ? record.venue.trim() : ''
  const year = typeof record.year === 'number' && Number.isInteger(record.year) && record.year >= 1000 && record.year <= 3000
    ? String(record.year)
    : ''
  const url = typeof record.url === 'string' ? record.url.trim() : ''
  const doi = normalizeDoi(record.doi) ?? doiOfUrl(url)
  const arxivId = normalizeArxivId(record.arxivId) ?? arxivIdOfUrl(url)
  const format = typeof record.format === 'string' ? record.format : ''

  const entryType = detectEntryType(venue, arxivId, format)
  const key = `${firstAuthorSurname(authors)}${year || 'nd'}${firstTitleWord(title)}`

  const lines: string[] = [`@${entryType}{${key},`]
  if (title !== '') lines.push(`  title = {${escapeBibtex(title)}},`)
  if (authors !== '') lines.push(`  author = {${bibtexAuthors(authors)}},`)
  if (entryType === 'inproceedings' && venue !== '') {
    lines.push(`  booktitle = {${escapeBibtex(venue)}},`)
  } else if (entryType === 'article' && venue !== '') {
    lines.push(`  journal = {${escapeBibtex(venue)}},`)
  } else if (venue !== '' && venue.toLowerCase() !== 'arxiv') {
    lines.push(`  howpublished = {${escapeBibtex(venue)}},`)
  }
  if (year !== '') lines.push(`  year = {${year}},`)
  if (doi !== null) lines.push(`  doi = {${doi}},`)
  if (arxivId !== null) {
    lines.push(`  eprint = {${arxivId}},`)
    lines.push('  archivePrefix = {arXiv},')
  }
  if (url !== '' && /^https?:\/\//i.test(url)) {
    lines.push(`  url = {${url}},`)
  }
  lines.push('}')
  return lines.join('\n')
}

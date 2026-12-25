import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import type { InstanceFace, LiteratureRecord } from '@dsh-scholar-board/contracts'
import { detectCaptureKind, literatureCaptureCapability } from '../src/literature/capture'
import type { CaptureResult } from '../src/literature/capture'
import { openRecords } from '../src/records/store'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const FACE: InstanceFace = { id: 'lit-1', widget: 'literature-records', props: {} }
const homes: string[] = []

afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true })
})

async function setup() {
  await mkdir(join(ROOT, '.debug'), { recursive: true })
  const dir = await mkdtemp(join(ROOT, '.debug', 'lit-cap-test-'))
  homes.push(dir)
  return await openRecords(join(dir, 'records.json'))
}

describe('literature.capture', () => {
  it('识别 DOI、arXiv 与 BibTeX 输入形态', () => {
    expect(detectCaptureKind('10.1109/TCOM.2025.001')).toBe('doi')
    expect(detectCaptureKind('https://doi.org/10.1109/TCOM.2025.001')).toBe('doi')
    expect(detectCaptureKind('2501.01234v2')).toBe('arxiv')
    expect(detectCaptureKind('https://arxiv.org/abs/2501.01234')).toBe('arxiv')
    expect(detectCaptureKind('@article{k, title={Demo}}')).toBe('bibtex')
    expect(detectCaptureKind('Just a plain title')).toBeNull()
  })

  it('解析 BibTeX（包括单行粘贴）并创建待读记录且拒绝重复 DOI', async () => {
    const store = await setup()
    const cap = literatureCaptureCapability(store)
    const bib = '@article{zhang2026demo, title={Synthetic RIS Channel}, author={Wei Zhang and Ming Chen}, journal={IEEE TCOM}, year={2026}, doi={10.1109/TCOM.2026.100}}'
    const first = await cap.call(FACE, { input: bib }, new AbortController().signal) as CaptureResult
    expect(first.status).toBe('created')
    if (first.status !== 'created') return
    const rec = first.record as LiteratureRecord
    expect(rec.stage).toBe('queued')
    expect(rec.doi).toBe('10.1109/tcom.2026.100')

    const second = await cap.call(FACE, { input: bib }, new AbortController().signal) as CaptureResult
    expect(second.status).toBe('duplicate')
    if (second.status !== 'duplicate') return
    expect(second.reason).toBe('doi')
    expect(second.existing.id).toBe(rec.id)
  })

  it('按 DOI 查询 Crossref 并返回补全空字段的重复提示', async () => {
    const store = await setup()
    const existing = await store.create(
      { kind: 'literature', title: 'Existing Paper', doi: '10.1000/abc', stage: 'reading' },
      { widget: 'literature-records', instance: 'lit-1' },
    )
    const cap = literatureCaptureCapability(store, {
      fetch: async () => new Response(JSON.stringify({
        message: {
          DOI: '10.1000/abc',
          title: ['Existing Paper'],
          author: [{ given: 'Ada', family: 'Lovelace' }],
          'container-title': ['Optica'],
          published: { 'date-parts': [[2025]] },
          URL: 'https://doi.org/10.1000/abc',
        },
      }), { status: 200, headers: { 'content-type': 'application/json' } }),
    })

    const res = await cap.call(FACE, { input: 'https://doi.org/10.1000/ABC' }, new AbortController().signal) as CaptureResult
    expect(res.status).toBe('duplicate')
    if (res.status !== 'duplicate') return
    expect(res.existing.id).toBe(existing.record.id)
    expect(res.missingPatch.authors).toBe('Ada Lovelace')
    expect(res.missingPatch.venue).toBe('Optica')
    expect(res.missingPatch.year).toBe(2025)
  })

  it('解析 arXiv Atom XML 并按主 ID 查重', async () => {
    const store = await setup()
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <entry>
    <id>http://arxiv.org/abs/2501.01234v2</id>
    <published>2025-01-05T12:00:00Z</published>
    <title>Synthetic Optical Detection</title>
    <author><name>Lin Mei</name></author>
    <link rel="alternate" href="http://arxiv.org/abs/2501.01234v2" />
  </entry>
</feed>`
    const cap = literatureCaptureCapability(store, {
      fetch: async () => new Response(xml, { status: 200, headers: { 'content-type': 'application/atom+xml' } }),
    })

    const first = await cap.call(FACE, { input: '2501.01234v2' }, new AbortController().signal) as CaptureResult
    expect(first.status).toBe('created')
    if (first.status !== 'created') return
    expect((first.record as LiteratureRecord).arxivId).toBe('2501.01234')
    expect((first.record as LiteratureRecord).stage).toBe('queued')

    const dup = await cap.call(FACE, { input: 'https://arxiv.org/abs/2501.01234v1' }, new AbortController().signal) as CaptureResult
    expect(dup.status).toBe('duplicate')
    if (dup.status === 'duplicate') expect(dup.reason).toBe('arxiv')
  })
})

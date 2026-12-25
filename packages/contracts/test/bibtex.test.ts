import { describe, expect, it } from 'vitest'
import { formatBibtex } from '../src/bibtex'

describe('formatBibtex', () => {
  it('将会议论文输出为 @inproceedings 且不包含缺失字段', () => {
    const out = formatBibtex({
      title: 'Semantic Speech Transmission under Low SNR',
      authors: 'Li, Wei and Chen, Ming',
      venue: 'IEEE ICASSP 2026',
      year: 2026,
      doi: '10.1109/ICASSP.2026.0001',
    })
    expect(out).toMatch(/^@inproceedings\{/)
    expect(out).toContain('booktitle = {IEEE ICASSP 2026},')
    expect(out).toContain('doi = {10.1109/icassp.2026.0001},')
    expect(out).not.toContain('journal =')
    expect(out).not.toContain('eprint =')
  })

  it('将期刊论文输出为 @article 并转义特殊字符', () => {
    const out = formatBibtex({
      title: '50% Gain & SNR_opt Analysis',
      authors: 'Alex Lin',
      venue: 'IEEE TCOM',
      year: 2025,
    })
    expect(out).toMatch(/^@article\{lin2025gain,/)
    expect(out).toContain('title = {50\\% Gain \\& SNR\\_opt Analysis},')
    expect(out).toContain('journal = {IEEE TCOM},')
  })

  it('将 arXiv 预印本输出为 @misc 并带上 archivePrefix', () => {
    const out = formatBibtex({
      title: 'Optical Fault Detection',
      arxivId: '2501.01234v2',
      url: 'https://arxiv.org/abs/2501.01234v2',
      format: 'preprint',
    })
    expect(out).toMatch(/^@misc\{refndoptical,/)
    expect(out).toContain('eprint = {2501.01234},')
    expect(out).toContain('archivePrefix = {arXiv},')
    expect(out).not.toContain('year =')
  })
})

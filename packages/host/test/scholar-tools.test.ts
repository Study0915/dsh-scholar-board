import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { SCHOLAR_TOOL_NAMES, ToolRefusal } from '@dsh-scholar-board/contracts'
import { openProposals } from '../src/records/proposals'
import { openRecords } from '../src/records/store'
import { createToolContext, toolSpecs } from '../src/tools'
import type { RouteContext } from '../src/routes'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const homes: string[] = []

afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true })
})

async function setup() {
  await mkdir(join(ROOT, '.debug'), { recursive: true })
  const dir = await mkdtemp(join(ROOT, '.debug', 'sch-tools-'))
  homes.push(dir)
  const recordStore = await openRecords(join(dir, 'records.json'))
  const proposalStore = await openProposals(join(dir, 'proposals.json'), recordStore)
  const route = { recordStore, proposalStore } as unknown as RouteContext
  const ctx = createToolContext(route, async () => route.board, async () => {})
  const specs = toolSpecs(ctx)
  return { recordStore, proposalStore, specs }
}

describe('scholar agent tools', () => {
  it('按标准编号检索只提供版本信息，核查日期只能手动维护', async () => {
    const { recordStore, specs } = await setup()
    const read = specs.find(s => s.name === SCHOLAR_TOOL_NAMES.read)!
    const propose = specs.find(s => s.name === SCHOLAR_TOOL_NAMES.propose)!
    const call = { callId: 'standard', signal: new AbortController().signal }
    const { record } = await recordStore.create({
      kind: 'standard', title: '规范', organization: 'Example', number: 'TS 12.345', version: '18.0.0',
      url: 'https://example.org/spec?token=sample', changes: [{ id: 'c1', number: 'CR 100', url: 'https://example.org/cr#private' }],
      sections: [{ id: 's1', location: '§ 2', design: '私人笔记' }],
    }, { widget: 'standard-records', instance: 's-1' })
    const result = await read.execute({ kind: 'standard', search: 'TS 12.345' }, call)
    expect(result).toMatchObject({ total: 1, records: [{ id: record.id, number: 'TS 12.345', version: '18.0.0' }] })
    expect(JSON.stringify(read.render(result))).not.toMatch(/example\.org|私人笔记|CR 100/)
    for (const checkedAt of ['2026-03-05', null]) {
      await expect(propose.execute({
        summary: '修改核查日期',
        items: [{ op: 'update', kind: 'standard', targetId: record.id, summary: '修改日期', fields: { checkedAt } }],
      }, call)).rejects.toThrow('核查日期')
    }
    expect(recordStore.get(record.id)).toEqual(record)
  })

  it('空选择或无效筛选不扩大到整个记录库，链接凭据不进入会话', async () => {
    const { recordStore, specs } = await setup()
    const read = specs.find((s) => s.name === SCHOLAR_TOOL_NAMES.read)!
    const call = { callId: 'scoped', signal: new AbortController().signal }
    const { record } = await recordStore.create({
      kind: 'literature', title: 'Paper', stage: 'queued', url: 'https://reader:pass@example.org/item?token=sample#private',
    }, { widget: 'literature-records', instance: 'l-1' })
    for (const args of [{}, { ids: [] }, { ids: [record.id, ''] }, { ids: 'invalid' }, { kind: 'literature', search: ' ' }]) {
      await expect(read.execute(args, call)).rejects.toThrow(ToolRefusal)
    }
    const result = await read.execute({ ids: [record.id] }, call)
    expect(result).toMatchObject({ total: 1, records: [{ id: record.id, url: 'https://example.org/item' }] })
    expect(JSON.stringify(read.render(result))).not.toMatch(/reader:pass|token=sample|#private/)
  })

  it('scholar_records_read 声明并发安全且不绑定远端环境，返回记录与修订号', async () => {
    const { recordStore, specs } = await setup()
    await recordStore.create({ kind: 'literature', title: 'RIS Beamforming', stage: 'queued' }, { widget: 'literature-records', instance: 'l-1' })

    const readTool = specs.find((s) => s.name === SCHOLAR_TOOL_NAMES.read)!
    expect(readTool.environment).toBe('independent')
    expect(readTool.isConcurrencySafe?.({})).toBe(true)

    const result = await readTool.execute({ kind: 'literature', search: 'RIS' }, { callId: 'c1', signal: new AbortController().signal }) as { total: number, records: Array<{ revision: number, title: string }> }
    expect(result.total).toBe(1)
    expect(result.records[0].title).toBe('RIS Beamforming')
    expect(result.records[0].revision).toBe(1)
  })

  it('scholar_records_propose 只写建议且不直接改动记录库', async () => {
    const { recordStore, proposalStore, specs } = await setup()
    const proposeTool = specs.find((s) => s.name === SCHOLAR_TOOL_NAMES.propose)!
    expect(proposeTool.environment).toBe('independent')
    expect(proposeTool.isConcurrencySafe).toBeUndefined()

    const out = await proposeTool.execute({
      summary: 'Add reading item',
      items: [{ op: 'create', kind: 'literature', summary: 'New paper', fields: { title: 'Optical AI', stage: 'queued' } }],
    }, { callId: 'c2', signal: new AbortController().signal }) as { proposal: { id: string } }

    expect(recordStore.snapshot()).toHaveLength(0)
    expect(proposalStore.get(out.proposal.id)).toBeDefined()
    expect(proposeTool.view?.(out)).toEqual(out)

    await expect(proposeTool.execute({
      summary: 'Bad propose',
      items: [{ op: 'create', kind: 'action', summary: 'Auto done', fields: { title: 'X', status: 'done' } }],
    }, { callId: 'c3', signal: new AbortController().signal })).rejects.toThrow(ToolRefusal)
  })
})

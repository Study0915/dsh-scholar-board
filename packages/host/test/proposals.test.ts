import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import type { ActionRecord } from '@dsh-scholar-board/contracts'
import { openProposals } from '../src/records/proposals'
import { openRecords } from '../src/records/store'
import { Refusal } from '../src/refusal'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const ACTOR = { widget: 'action-items', instance: 'a-1' }
const homes: string[] = []

afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true })
})

async function setup() {
  await mkdir(join(ROOT, '.debug'), { recursive: true })
  const dir = await mkdtemp(join(ROOT, '.debug', 'prop-test-'))
  homes.push(dir)
  const records = await openRecords(join(dir, 'records.json'))
  const file = join(dir, 'proposals.json')
  const proposals = await openProposals(file, records)
  return { records, proposals, file }
}

describe('openProposals', () => {
  it('无有效勾选时保留待确认状态', async () => {
    const { records, proposals } = await setup()
    const { id } = await proposals.create({
      summary: 'Follow-up',
      items: [{ op: 'create', kind: 'action', summary: 'Review', fields: { title: 'Review', status: 'todo' } }],
    })
    for (const selection of [[], [0, 5], [-1], [0.5]]) {
      await expect(proposals.apply(id, selection)).rejects.toMatchObject({ status: 400 })
    }
    expect(records.snapshot()).toHaveLength(0)
    expect(proposals.get(id)?.status).toBe('pending')
  })

  it('并发确认和关闭不重复写入或覆盖已确认结果', async () => {
    const { records, proposals, file } = await setup()
    const { id } = await proposals.create({
      summary: 'Concurrent',
      items: [{ op: 'create', kind: 'action', summary: 'Review', fields: { title: 'Review', status: 'todo' } }],
    })
    await Promise.all([proposals.apply(id, [0]), proposals.apply(id, [0]), proposals.dismiss(id)])
    expect(records.snapshot()).toHaveLength(1)
    expect((await openProposals(file, records)).get(id)?.status).toBe('applied')
  })

  it('拒绝违反认知边界的自动完成字段', async () => {
    const { proposals } = await setup()
    await expect(proposals.create({
      summary: 'mark done',
      items: [{ op: 'create', kind: 'action', summary: 'auto done', fields: { title: 't', status: 'done' } }],
    })).rejects.toThrow(Refusal)
    await expect(proposals.create({
      summary: 'mark understood',
      items: [{ op: 'create', kind: 'literature', summary: 'auto read', fields: { title: 'p', stage: 'understood' } }],
    })).rejects.toThrow(Refusal)
    await expect(proposals.create({
      summary: 'mark succeeded',
      items: [{ op: 'create', kind: 'run', summary: 'auto run', fields: { title: 'r', status: 'succeeded' } }],
    })).rejects.toThrow(Refusal)
    await expect(proposals.create({
      summary: 'mark submitted',
      items: [{ op: 'create', kind: 'manuscript', summary: 'auto submit', fields: { title: 'm', stage: 'submitted' } }],
    })).rejects.toThrow(Refusal)
  })

  it('支持持久化、部分勾选写入、幂等与修订号冲突检测', async () => {
    const { records, proposals, file } = await setup()
    const created = await records.create({ kind: 'action', title: 'Initial task', status: 'todo' }, ACTOR)

    const prop = await proposals.create({
      summary: 'Batch update',
      rationale: 'Based on meeting note',
      sourceRefs: [{ kind: 'action', id: created.record.id }],
      items: [
        { op: 'create', kind: 'action', summary: 'Follow-up A', fields: { title: 'Follow-up A', status: 'todo' } },
        { op: 'update', kind: 'action', targetId: created.record.id, baseRevision: created.revision, summary: 'Rename task', fields: { title: 'Renamed task' } },
        { op: 'create', kind: 'action', summary: 'Skipped B', fields: { title: 'Skipped B', status: 'todo' } },
      ],
    })
    expect(prop.items[1].before).toEqual({ title: 'Initial task' })

    // Simulate concurrent edit before apply
    await records.update(created.record.id, created.revision, { title: 'User edited first' }, ACTOR)

    const applied = await proposals.apply(prop.id, [0, 1])
    expect(applied.status).toBe('partial')
    expect(applied.items[0].status).toBe('applied')
    expect(applied.items[1].status).toBe('conflict')
    expect(applied.items[2].status).toBe('skipped')

    const reloaded = await openProposals(file, records)
    expect(reloaded.get(prop.id)?.items[1].status).toBe('conflict')
    expect((records.get(created.record.id) as ActionRecord).title).toBe('User edited first')

    // Re-applying is idempotent
    const again = await reloaded.apply(prop.id, [0, 1])
    expect(again.items[0].status).toBe('applied')
    expect(records.snapshot({ kind: 'action' })).toHaveLength(2)
  })
})

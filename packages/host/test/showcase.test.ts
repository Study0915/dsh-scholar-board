import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { openShowcase } from '../src/records/showcase'
import { openRecords } from '../src/records/store'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const homes: string[] = []

afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true })
})

describe('openShowcase', () => {
  it('显式载入合成示例数据、幂等防重复，且清理时只删除示例记录不影响真实记录', async () => {
    await mkdir(join(ROOT, '.debug'), { recursive: true })
    const dir = await mkdtemp(join(ROOT, '.debug', 'showcase-test-'))
    homes.push(dir)
    const store = await openRecords(join(dir, 'records.json'))
    const userRec = await store.create({ kind: 'action', title: '真实个人任务', status: 'todo' }, { widget: 'action-items', instance: 'u-1' })

    const showcase = await openShowcase(join(dir, 'showcase.json'), store)
    expect(showcase.count()).toBe(0)

    const [loaded, concurrent] = await Promise.all([showcase.load(), showcase.load()])
    expect(concurrent).toEqual({ loaded: 0, total: loaded.loaded })
    expect(loaded.loaded).toBeGreaterThanOrEqual(14)
    expect(showcase.count()).toBe(loaded.loaded)
    const standards = store.snapshot().filter(record => record.kind === 'standard')
    expect(standards).toHaveLength(2)
    const previous = standards.find(record => record.checkedAt)
    expect(previous?.sections?.[0]?.requirementId).toBe('req1')
    expect(standards.find(record => !record.checkedAt)?.previousId).toBe(previous?.id)

    const again = await showcase.load()
    expect(again.loaded).toBe(0)
    expect(again.total).toBe(loaded.loaded)

    const cleared = await showcase.clear()
    expect(cleared.removed).toBe(loaded.loaded)
    expect(showcase.count()).toBe(0)
    expect(store.get(userRec.record.id)?.title).toBe('真实个人任务')
    expect(store.snapshot()).toHaveLength(1)
  })
})

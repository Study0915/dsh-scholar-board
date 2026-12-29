import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, onTestFinished } from 'vitest'
import { RECORDS_LIMITS, type RecordsView } from '@dsh-scholar-board/contracts'
import { recordsSource } from '../src/records/access'
import { exportRecords, importRecords, previewRecords } from '../src/records/exchange'
import { openRecords } from '../src/records/store'

const actor = { widget: 'standard-records', instance: 'standards-card' }
const specification = { kind: 'standard', title: '链路预算示例', organization: 'Example', number: 'TS 04', version: '1.0' }
const day = 86_400_000
const epoch = Date.UTC(2026, 0, 1)

async function storage() {
  const debug = fileURLToPath(new URL('../../../.debug/', import.meta.url))
  await mkdir(debug, { recursive: true })
  const home = await mkdtemp(join(debug, 'standard-records-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  return await openRecords(join(home, 'records.json'), { now: () => epoch })
}

describe('标准阅读卡与记录存储', () => {
  it('内置卡与声明 kind 的用户卡同步读取活跃标准，核查日期可以撤销', async () => {
    const store = await storage()
    await store.create({ kind: 'literature', title: '同名文献', stage: 'queued' }, actor)
    const source = recordsSource(store)
    const views: RecordsView[] = []
    const stop = source.subscribe!({ id: actor.instance, widget: actor.widget, props: {} }, value => views.push(value as RecordsView))
    onTestFinished(stop)
    expect(views.at(-1)?.records).toEqual([])
    const { record } = await store.create({ ...specification, checkedAt: '2025-12-31' }, actor)
    expect(views.at(-1)?.records).toEqual([record])
    const reset = await store.update(record.id, 1, { checkedAt: null }, actor)
    expect(reset.record).not.toHaveProperty('checkedAt')
    const archived = await store.archive(record.id, reset.revision, actor)
    expect(views.at(-1)?.records).toEqual([])
    const restored = await store.restore(record.id, archived.revision, actor)
    expect(views.at(-1)?.records).toEqual([restored.record])
    const user = { id: 'custom', widget: 'reader', props: { kind: 'standard' } }
    expect(await source.read(user)).toEqual(views.at(-1))
  })

  it('前版回收和过期清理不影响后续版本，单独导出仍保留悬空引用', async () => {
    const store = await storage()
    const { record: original } = await store.create(specification, actor)
    const { record: newer } = await store.create({ ...specification, version: '1.1', previousId: original.id }, actor)
    await store.trash(original.id, 1, actor)
    expect(store.view({ kind: 'standard', includeTrashed: true }).total).toBe(2)
    const reopened = await openRecords(store.file, { now: () => epoch + RECORDS_LIMITS.trashDays * day })
    expect(reopened.get(original.id)).toBeUndefined()
    expect(reopened.get(newer.id)).toEqual(newer)
    const bytes = exportRecords(reopened, { includeArchived: false, includeTrashed: false, kinds: ['standard'] }, epoch)
    const target = await storage()
    await importRecords(target, bytes, epoch)
    expect(target.snapshot({ references: { kind: 'standard', id: original.id } })).toMatchObject([
      { version: '1.1', previousId: original.id },
    ])
  })

  it('旧包没有标准时可继续导入，新版超出字节预算时保留已有内容', async () => {
    const source = await storage()
    await source.create({ kind: 'project', title: '旧项目' }, actor)
    const bytes = exportRecords(source, { includeArchived: false, includeTrashed: false }, epoch)
    expect(previewRecords(bytes).byKind.standard).toBe(0)
    const target = await storage()
    const { record } = await target.create(specification, actor)
    await importRecords(target, bytes, epoch)
    const before = await readFile(target.file)
    const sections = Array.from({ length: 12 }, (_, i) => ({
      id: String(i), location: '§ ' + i, design: '测'.repeat(RECORDS_LIMITS.standardText),
    }))
    await expect(target.update(record.id, 1, { sections }, actor)).rejects.toMatchObject({ status: 413 })
    expect(await readFile(target.file)).toEqual(before)
    expect(target.get(record.id)).toEqual(record)
    expect(target.view({ kind: 'project' }).total).toBe(1)
  })

  it('磁盘里的损坏条款给出记录位置并保留原文件', async () => {
    const store = await storage()
    const { record } = await store.create(specification, actor)
    const broken = JSON.stringify({ version: 1, records: [{ ...record, sections: [{ id: 's1', location: '' }] }] })
    await writeFile(store.file, broken)
    await expect(openRecords(store.file)).rejects.toThrow(/第 1 条记录.*条款.*位置/)
    expect(await readFile(store.file, 'utf8')).toBe(broken)
  })
})

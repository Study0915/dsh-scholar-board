import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'
import type { DomainRecord } from '@dsh-scholar-board/contracts'
import { recordReferences } from '@dsh-scholar-board/contracts'
import { openRecords } from '../src/records/store'
import { exportRecords, importRecords, previewRecords } from '../src/records/exchange'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const homes: string[] = []
const actor = { widget: 'research-records', instance: 'synthetic-card' }

afterEach(async () => {
  for (const home of homes.splice(0)) await rm(home, { recursive: true, force: true })
})

/** 在隔离目录使用真实记录存储与磁盘。 */
async function setup() {
  await mkdir(join(root, '.debug'), { recursive: true })
  const home = await mkdtemp(join(root, '.debug', 'relations-test-'))
  homes.push(home)
  return await openRecords(join(home, 'records.json'), { now: () => Date.UTC(2026, 0, 1) })
}

describe('标准的版本、条款和变更请求', () => {
  const standard = { kind: 'standard', title: '信号测试规范', organization: 'Example', number: 'TS 12.345', release: 'R18', version: '18.1.0' }
  const section = { id: 's1', location: '§ 7.3', understanding: '接收端门限', design: '固定虚警率', question: '适用的样本数' }
  const change = { id: 'c1', number: 'CR 013', summary: '补充测试项', impact: '重新测量', url: 'https://example.org/cr' }

  it('各个 Release 和版本独立保存，核查日期与条款不随版本移动', async () => {
    const store = await setup()
    const { record: original } = await store.create({
      ...standard, sections: [section], changes: [change], checkedAt: '2024-02-29',
    }, actor)
    const { record: patch } = await store.create({ ...standard, version: '18.2.0', previousId: original.id }, actor)
    const { record: next } = await store.create({ ...standard, release: 'R19', version: '19.0.0', previousId: patch.id }, actor)
    for (const fields of [{ version: '19.0.0' }, { organization: 'New' }, { number: 'TS 12.346' }, { release: null }, { previousId: original.id }]) {
      await expect(store.update(original.id, 1, fields, actor)).rejects.toMatchObject({ status: 400 })
    }
    const saved = await store.update(next.id, 1, { version: '19.0.0', release: 'R19', publishedAt: '2026-07-10' }, actor)
    await expect(store.update(next.id, 1, { checkedAt: '2026-07-11' }, actor)).rejects.toMatchObject({ status: 409 })
    const reopened = await openRecords(store.file)
    expect(reopened.get(original.id)).toEqual(original)
    expect(reopened.get(next.id)).toEqual(saved.record)
    expect(reopened.get(next.id)).not.toHaveProperty('checkedAt')
    expect(reopened.view({ references: { kind: 'standard', id: original.id } }).records).toEqual([patch])
    expect(reopened.view({ search: 'example ts 12.345' }).total).toBe(3)
    for (const search of ['18.1.0', '2024-02-29', '§ 7.3', '接收端', '虚警率', '样本数', 'cr 013', '补充测试', '重新测量']) {
      expect(reopened.view({ kind: 'standard', search }).records).toEqual([original])
    }
  })

  it('前版允许缺失，拒绝相同版号、跨规范与循环引用', async () => {
    const store = await setup()
    const { record: original } = await store.create({ ...standard, previousId: 'missing' }, actor)
    const newer = { ...standard, previousId: original.id }
    await expect(store.create(newer, actor)).rejects.toThrow('与前版重复')
    await expect(store.create({ ...newer, number: 'TS 12.346' }, actor)).rejects.toThrow('规范编号')
    const { record: next } = await store.create({ ...newer, release: 'R19' }, actor)
    await expect(store.update(original.id, 1, { previousId: next.id }, actor)).rejects.toThrow('循环')
    const bad = gzipSync(JSON.stringify({ format: 1, records: [next, { ...original, previousId: next.id }] }))
    expect(() => previewRecords(bad)).toThrow('循环')
    expect(store.get(original.id)).toEqual(original)
  })

  it('写入与导入按相同规则验证必填字段、日历日期和条目', async () => {
    const store = await setup()
    const { record } = await store.create(standard, actor)
    for (const invalid of [
      { number: ' ' }, { title: '' }, { organization: 'x'.repeat(81) }, { version: null }, { release: 'x'.repeat(33) },
      { publishedAt: '2026-02-29' }, { checkedAt: '2026-04-31' }, { checkedAt: '2026-01-02T00:00:00Z' },
      { url: 'file:///local' }, { changes: [{ ...change, url: 'ftp://example.org' }] }, { changes: [{ ...change, number: '' }] },
      { sections: [section, section] }, { changes: [change, change] }, { sections: [{ ...section, location: '' }] },
      { sections: [{ ...section, projectId: null, requirementId: 'r' }] }, { sections: [{ ...section, deliverableId: 'd' }] },
      { sections: [{ ...section, question: 'x'.repeat(2001) }] }, { changes: [{ ...change, impact: 'x'.repeat(2001) }] },
      { sections: Array.from({ length: 101 }, (_, index) => ({ ...section, id: String(index) })) },
    ]) {
      await expect(store.create({ ...standard, ...invalid }, actor)).rejects.toMatchObject({ status: 400 })
      const bad = gzipSync(JSON.stringify({ format: 1, records: [record, { ...record, id: 'other', ...invalid }] }))
      expect(() => previewRecords(bad)).toThrow()
      await expect(importRecords(store, bad, Date.now())).rejects.toMatchObject({ status: 400 })
    }
    for (const invalid of [{ sections: null }, { changes: [{ ...change, extra: 'unknown' }] }]) {
      const bad = gzipSync(JSON.stringify({ format: 1, records: [{ ...record, ...invalid }] }))
      expect(() => previewRecords(bad)).toThrow('字段格式不合法')
    }
    expect(store.snapshot()).toEqual([record])
  })

  it('导入重映射前版、项目、研究、运行及反向证据，保留条款、需求和交付的局部 id', async () => {
    const store = await setup()
    const { record: first } = await store.create(standard, actor)
    const { record: second } = await store.create({ ...standard, version: '18.2.0', previousId: first.id }, actor)
    const reference = { kind: second.kind, id: second.id }
    // 局部 id 即使恰好与整条记录的 id 相同，备份时也不能被改写。
    const { record: project } = await store.create({
      kind: 'project', title: '链路验证',
      requirements: [{ id: first.id, title: '目标门限', version: 'v1', status: 'confirmed', sources: [reference] }],
      deliverables: [{ id: 'd1', name: '报告', version: 'v1', status: 'review', requirements: [{ id: first.id, version: 'v1' }] }],
    }, actor)
    const { record: research } = await store.create({
      kind: 'research', title: '测量方法', method: 'experiment', conclusionEvidence: [{ ...reference, revision: 1, entryId: section.id }],
    }, actor)
    const { record: run } = await store.create({ kind: 'run', title: '实测', status: 'planned', plan: { kind: 'research', id: research.id } }, actor)
    await store.update(second.id, 1, {
      sections: [
        { ...section, projectId: project.id, requirementId: first.id, deliverableId: 'd1', researchId: research.id, runId: run.id },
        { id: 's2', location: '§ 8', projectId: project.id, researchId: 'missing' },
      ],
      changes: [change], related: [{ kind: 'project', id: project.id }],
    }, actor)
    await store.archive(first.id, 1, actor)
    const bytes = exportRecords(store, { includeArchived: true, includeTrashed: false }, Date.now())
    expect(previewRecords(bytes).byKind.standard).toBe(2)
    const target = await setup()
    expect(await importRecords(target, bytes, Date.now())).toBe(5)
    const old = target.snapshot({ kind: 'standard', includeArchived: true }).find(row => row.archived)!
    const current = target.snapshot({ kind: 'standard' })[0]
    const linked = target.snapshot({ kind: 'project' })[0]
    const experiment = target.snapshot({ kind: 'research' })[0]
    const result = target.snapshot({ kind: 'run' })[0]
    expect(old.id).not.toBe(first.id)
    expect(current).toMatchObject({
      previousId: old.id, changes: [change],
      sections: [
        { ...section, projectId: linked.id, requirementId: first.id, deliverableId: 'd1', researchId: experiment.id, runId: result.id },
        { id: 's2', location: '§ 8', projectId: linked.id, researchId: 'missing' },
      ],
    })
    expect(linked).toMatchObject({ deliverables: [{ requirements: [{ id: first.id }] }] })
    expect(experiment).toMatchObject({ conclusionEvidence: [{ id: current.id, revision: 1, entryId: section.id }] })
    expect(recordReferences(current).filter(row => row.kind === 'project')).toEqual([{ kind: 'project', id: linked.id }])
    expect(new Set(target.snapshot({ references: { kind: 'standard', id: current.id } }))).toEqual(new Set([linked, experiment]))
    expect(target.snapshot({ kind: 'standard', references: { kind: 'run', id: result.id } })).toEqual([current])
  })
})

describe('跨类型关联与反向引用', () => {
  it('文献、研究和事务互相关联，生命周期与备份不丢引用', async () => {
    const store = await setup()
    const literature = (await store.create({ kind: 'literature', title: 'Synthetic reference', stage: 'queued' }, actor)).record
    const research = (await store.create({ kind: 'research', title: 'Synthetic analysis', method: 'simulation', related: [{ kind: literature.kind, id: literature.id }] }, actor)).record
    const chore = (await store.create({ kind: 'chore', title: 'Synthetic follow-up', category: 'Research', status: 'todo', related: [{ kind: literature.kind, id: literature.id }] }, actor)).record
    const query = { references: { kind: literature.kind, id: literature.id } }
    expect(new Set(store.view(query).records.map(row => row.id))).toEqual(new Set([research.id, chore.id]))
    const archived = await store.archive(chore.id, chore.revision, actor)
    expect(store.view(query).records.map(row => row.id)).toEqual([research.id])
    expect(store.view({ ...query, includeArchived: true }).records).toHaveLength(2)
    await store.trash(chore.id, archived.revision, actor)
    expect(store.view({ ...query, includeArchived: true }).records).toHaveLength(1)
    expect(store.view({ ...query, includeArchived: true, includeTrashed: true }).records).toHaveLength(2)
    const target = await setup()
    await importRecords(target, exportRecords(store, { includeArchived: true, includeTrashed: true }, Date.now()), Date.now())
    const restoredLiterature = target.snapshot().find(row => row.kind === 'literature') as DomainRecord
    expect(target.snapshot({ references: { kind: 'literature', id: restoredLiterature.id }, includeArchived: true, includeTrashed: true })).toHaveLength(2)
  })

  it('来源、派生会议与毕业论文成果进入同一反向查询，重复关系只计一次', async () => {
    const store = await setup()
    const original = (await store.create({ kind: 'meeting', title: 'Original' }, actor)).record
    const derived = (await store.create({ kind: 'meeting', title: 'Derived', derivedFrom: original.id, related: [{ kind: 'meeting', id: original.id }] }, actor)).record
    const action = (await store.create({ kind: 'action', title: 'Follow-up', status: 'todo', source: { kind: 'meeting', id: original.id } }, actor)).record
    expect(recordReferences(derived)).toEqual([{ kind: 'meeting', id: original.id }])
    expect(new Set(store.view({ references: { kind: 'meeting', id: original.id } }).records.map(row => row.id))).toEqual(new Set([derived.id, action.id]))
    const research = (await store.create({ kind: 'research', title: 'Result', method: 'derivation' }, actor)).record
    const thesis = (await store.create({ kind: 'thesis', title: 'Thesis', results: [{ id: 'result-1', kind: 'research', recordId: research.id }] }, actor)).record
    expect(store.view({ references: { kind: 'research', id: research.id } }).records.map(row => row.id)).toEqual([thesis.id])
  })

  it('自关联和重复引用被拒绝，失败不改动磁盘，来源缺失仍保留引用', async () => {
    const store = await setup()
    const record = (await store.create({ kind: 'research', title: 'Analysis', method: 'simulation' }, actor)).record
    const before = await readFile(store.file, 'utf8')
    await expect(store.update(record.id, record.revision, { related: [{ kind: record.kind, id: record.id }] }, actor)).rejects.toMatchObject({ status: 400 })
    expect(await readFile(store.file, 'utf8')).toBe(before)
    const ref = { kind: 'literature', id: 'missing-reference' }
    await expect(store.update(record.id, record.revision, { related: [{ kind: 'unknown', id: 'not-a-type' }] }, actor)).rejects.toMatchObject({ status: 400 })
    await expect(store.update(record.id, record.revision, { related: [ref, ref] }, actor)).rejects.toMatchObject({ status: 400 })
    const updated = await store.update(record.id, record.revision, { related: [ref] }, actor)
    expect(recordReferences(updated.record)).toEqual([ref])
    await expect(store.update(record.id, record.revision, { related: [] }, actor)).rejects.toMatchObject({ status: 409 })
  })

  it('成员引用进入反向查询：参与者、负责人、评审与接手人只计一次', async () => {
    const store = await setup()
    const member = (await store.create({ kind: 'member', title: '成员', enabled: true }, actor)).record
    const meeting = (await store.create({ kind: 'meeting', title: '会议', participants: [member.id] }, actor)).record
    const action = (await store.create({ kind: 'action', title: '行动', status: 'todo', owner: member.id, collaborators: [member.id] }, actor)).record
    const project = (await store.create({
      kind: 'project',
      title: '项目',
      tasks: [{ id: 't1', title: '任务', status: 'todo', owner: member.id, confirmers: [member.id] }],
      reviews: [{ id: 'r1', target: 'project', reviewer: member.id, opinion: '可以', decision: '通过' }],
      handovers: [{ id: 'h1', receiver: member.id, confirmed: false }],
    }, actor)).record
    expect(recordReferences(action).filter((ref) => ref.kind === 'member')).toEqual([{ kind: 'member', id: member.id }])
    const query = { references: { kind: 'member', id: member.id } }
    expect(new Set(store.view(query).records.map((row) => row.id))).toEqual(new Set([meeting.id, action.id, project.id]))
    await store.update(member.id, member.revision, { enabled: false }, actor)
    expect(new Set(store.view(query).records.map((row) => row.id))).toEqual(new Set([meeting.id, action.id, project.id]))
  })

  it('分页可读完超过单页上限的记录，排序稳定且不静默遗漏', async () => {
    const store = await setup()
    for (let index = 0; index < 205; index += 1) await store.create({ kind: 'meeting', title: `Synthetic ${index}` }, actor)
    const first = store.view()
    expect(first.records).toHaveLength(200)
    expect(first.nextOffset).toBe(200)
    const last = store.view({ offset: first.nextOffset })
    expect(last.records).toHaveLength(5)
    expect(last.truncated).toBe(false)
    expect(last.nextOffset).toBeUndefined()
    expect(new Set([...first.records, ...last.records].map(row => row.id)).size).toBe(205)
    expect(store.view().records.map(row => row.id)).toEqual(first.records.map(row => row.id))
    expect(() => store.view({ offset: -1 })).toThrow('offset')
  })
})

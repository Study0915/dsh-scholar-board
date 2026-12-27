/**
 * 科研建议持久化存储（`<home>/proposals.json`）：保存 DSH 会话助手提交的待确认变更，
 * 由用户逐项确认后按 `baseRevision` 原子写入共享记录库。
 */
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type {
  ProposalItem,
  ProposalStatus,
  RecordKind,
  RecordRef,
  ScholarProposal,
} from '@dsh-scholar-board/contracts'
import {
  RECORD_KINDS,
  SCHOLAR_PROPOSAL_LIMITS,
  forbiddenProposalFieldReason,
} from '@dsh-scholar-board/contracts'
import { createWriteQueue, writeJsonFile } from '../disk'
import { isRecord } from '../guards'
import { Refusal } from '../refusal'
import type { RecordsStore } from './store'

export interface ProposalInputItem {
  op: 'create' | 'update'
  kind: RecordKind
  targetId?: string
  baseRevision?: number
  summary: string
  fields: Record<string, unknown>
}

export interface ProposalStore {
  list(status?: ProposalStatus): ScholarProposal[]
  get(id: string): ScholarProposal | undefined
  create(input: {
    summary: string
    rationale?: string
    sourceRefs?: RecordRef[]
    items: ProposalInputItem[]
  }): Promise<ScholarProposal>
  apply(id: string, selectedIndices: number[]): Promise<ScholarProposal>
  dismiss(id: string): Promise<ScholarProposal>
}

function summarizeStatus(items: ProposalItem[]): ProposalStatus {
  const applied = items.filter((i) => i.status === 'applied').length
  const pending = items.filter((i) => i.status === 'pending').length
  if (pending === items.length) return 'pending'
  if (applied === items.length) return 'applied'
  if (applied > 0) return 'partial'
  if (items.some((i) => i.status === 'conflict' || i.status === 'rejected')) return 'partial'
  return 'dismissed'
}

export async function openProposals(file: string, records: RecordsStore): Promise<ProposalStore> {
  let proposals: ScholarProposal[] = []
  if (existsSync(file)) {
    const raw = await readFile(file, 'utf8')
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) proposals = parsed as ScholarProposal[]
  }

  const queue = createWriteQueue()
  const persist = async (): Promise<void> => writeJsonFile(file, proposals)
  const store: ProposalStore = {
    list(status) {
      const sorted = [...proposals].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return status ? sorted.filter((p) => p.status === status) : sorted
    },
    get(id) {
      return proposals.find((p) => p.id === id)
    },
    async create(input) {
      const summary = input.summary.trim()
      if (!summary || summary.length > SCHOLAR_PROPOSAL_LIMITS.summaryLength) {
        throw new Refusal(400, '建议摘要不能为空或过长')
      }
      if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > SCHOLAR_PROPOSAL_LIMITS.itemsPerProposal) {
        throw new Refusal(400, '每次建议需包含 1 至 20 项变更')
      }
      const items: ProposalItem[] = input.items.map((item, index) => {
        if (!RECORD_KINDS.includes(item.kind)) throw new Refusal(400, `不支持的记录类型：${String(item.kind)}`)
        if (item.op !== 'create' && item.op !== 'update') throw new Refusal(400, `不支持的操作：${String(item.op)}`)
        if (!isRecord(item.fields)) throw new Refusal(400, '变更字段必须是对象')
        const forbidden = forbiddenProposalFieldReason(item.kind, item.fields)
        if (forbidden) throw new Refusal(400, forbidden)

        let before: Record<string, unknown> | undefined
        let baseRevision = item.baseRevision
        if (item.op === 'update') {
          if (!item.targetId) throw new Refusal(400, '更新建议必须指定 targetId')
          const current = records.get(item.targetId)
          if (!current) throw new Refusal(404, `找不到要更新的记录：${item.targetId}`)
          if (current.kind !== item.kind) throw new Refusal(400, `记录类型不匹配：期望 ${item.kind}，实际 ${current.kind}`)
          if (baseRevision === undefined) baseRevision = current.revision
          before = {}
          const recObj = current as unknown as Record<string, unknown>
          for (const key of Object.keys(item.fields)) {
            if (key in recObj) before[key] = recObj[key]
          }
        }
        return {
          index,
          op: item.op,
          kind: item.kind,
          ...(item.targetId ? { targetId: item.targetId } : {}),
          ...(baseRevision === undefined ? {} : { baseRevision }),
          summary: item.summary.trim().slice(0, SCHOLAR_PROPOSAL_LIMITS.summaryLength),
          fields: item.fields,
          ...(before ? { before } : {}),
          status: 'pending',
        }
      })

      const now = new Date().toISOString()
      const proposal: ScholarProposal = {
        id: `prop-${randomUUID().slice(0, 12)}`,
        createdAt: now,
        updatedAt: now,
        status: 'pending',
        summary,
        ...(input.rationale ? { rationale: input.rationale.trim().slice(0, SCHOLAR_PROPOSAL_LIMITS.rationaleLength) } : {}),
        sourceRefs: (input.sourceRefs ?? []).slice(0, SCHOLAR_PROPOSAL_LIMITS.sourceRefsPerProposal),
        items,
      }
      proposals = [proposal, ...proposals].slice(0, SCHOLAR_PROPOSAL_LIMITS.proposals)
      await persist()
      return proposal
    },
    async apply(id, selectedIndices) {
      const proposal = proposals.find((p) => p.id === id)
      if (!proposal) throw new Refusal(404, '找不到该条科研建议')
      if (proposal.status !== 'pending' && proposal.status !== 'partial') return proposal
      if (!Array.isArray(selectedIndices) || selectedIndices.length === 0 ||
        selectedIndices.some(i => !Number.isInteger(i) || i < 0 || i >= proposal.items.length)) {
        throw new Refusal(400, '请明确勾选有效的建议项')
      }
      const chosen = new Set(selectedIndices)
      const actor = { widget: 'scholar-agent', instance: proposal.id }

      for (const item of proposal.items) {
        if (item.status !== 'pending') continue
        if (!chosen.has(item.index)) {
          item.status = 'skipped'
          continue
        }
        try {
          const forbidden = forbiddenProposalFieldReason(item.kind, item.fields)
          if (forbidden) {
            item.status = 'rejected'
            item.error = forbidden
            continue
          }
          if (item.op === 'create') {
            const res = await records.create({ ...item.fields, kind: item.kind }, actor)
            item.status = 'applied'
            item.appliedId = res.record.id
          } else {
            const res = await records.update(item.targetId!, item.baseRevision ?? 0, item.fields, actor)
            item.status = 'applied'
            item.appliedId = res.record.id
          }
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error)
          if (error instanceof Refusal && error.status === 409) {
            item.status = 'conflict'
            item.error = '记录已在他处修改，请重新读取后再确认'
          } else {
            item.status = 'rejected'
            item.error = msg
          }
        }
      }
      proposal.status = summarizeStatus(proposal.items)
      proposal.updatedAt = new Date().toISOString()
      await persist()
      return proposal
    },
    async dismiss(id) {
      const proposal = proposals.find((p) => p.id === id)
      if (!proposal) throw new Refusal(404, '找不到该条科研建议')
      if (!proposal.items.some(item => item.status === 'pending')) return proposal
      for (const item of proposal.items) {
        if (item.status === 'pending') item.status = 'skipped'
      }
      proposal.status = proposal.items.some((i) => i.status === 'applied') ? 'partial' : 'dismissed'
      proposal.updatedAt = new Date().toISOString()
      await persist()
      return proposal
    },
  }
  // 看板与会话可以同时确认同一条建议。先排队再检查状态，覆盖整个记录写入过程。
  return {
    ...store,
    create: input => queue(() => store.create(input)),
    apply: (id, selected) => queue(() => store.apply(id, selected)),
    dismiss: id => queue(() => store.dismiss(id)),
  }
}

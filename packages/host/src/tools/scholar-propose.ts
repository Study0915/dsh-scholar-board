/**
 * 科研写入建议工具（`scholar_records_propose`，D9、D36）：只生成待确认建议并持久化到 `proposals.json`，
 * 绝不直接修改共享记录库。用户须在会话内联审批卡片或看板抽屉逐项确认后才按 `baseRevision` 写入。
 */
import type { RecordKind, RecordRef, ScholarProposal, WidgetToolSpec } from '@dsh-scholar-board/contracts'
import { RECORD_KINDS, SCHOLAR_PROPOSAL_LIMITS, SCHOLAR_TOOL_NAMES, ToolRefusal } from '@dsh-scholar-board/contracts'
import { isRecord } from '../guards'
import type { ProposalInputItem } from '../records/proposals'
import { Refusal } from '../refusal'
import type { ToolContext } from './index'

function parseSourceRefs(raw: unknown): RecordRef[] {
  if (!Array.isArray(raw)) return []
  const refs: RecordRef[] = []
  for (const item of raw.slice(0, SCHOLAR_PROPOSAL_LIMITS.sourceRefsPerProposal)) {
    if (!isRecord(item)) continue
    if (typeof item.kind === 'string' && RECORD_KINDS.includes(item.kind as RecordKind) && typeof item.id === 'string' && item.id.trim() !== '') {
      refs.push({ kind: item.kind as RecordKind, id: item.id.trim() })
    }
  }
  return refs
}

function parseItems(raw: unknown): ProposalInputItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ToolRefusal('items 必须是非空变更数组（1 至 20 项）')
  }
  return raw.map((entry, idx) => {
    if (!isRecord(entry)) throw new ToolRefusal(`items[${String(idx)}] 必须是对象`)
    const op = entry.op
    if (op !== 'create' && op !== 'update') throw new ToolRefusal(`items[${String(idx)}].op 必须是 create 或 update`)
    const kind = entry.kind
    if (typeof kind !== 'string' || !RECORD_KINDS.includes(kind as RecordKind)) {
      throw new ToolRefusal(`items[${String(idx)}].kind 不受支持：${String(kind)}`)
    }
    const summary = typeof entry.summary === 'string' ? entry.summary.trim() : ''
    if (!summary) throw new ToolRefusal(`items[${String(idx)}].summary 不能为空`)
    if (!isRecord(entry.fields)) throw new ToolRefusal(`items[${String(idx)}].fields 必须是对象`)
    const targetId = typeof entry.targetId === 'string' && entry.targetId.trim() !== '' ? entry.targetId.trim() : undefined
    const baseRevision = typeof entry.baseRevision === 'number' && Number.isInteger(entry.baseRevision) && entry.baseRevision >= 0
      ? entry.baseRevision
      : undefined
    return {
      op,
      kind: kind as RecordKind,
      ...(targetId === undefined ? {} : { targetId }),
      ...(baseRevision === undefined ? {} : { baseRevision }),
      summary,
      fields: entry.fields,
    }
  })
}

export function scholarProposeTool(context: ToolContext): WidgetToolSpec {
  return {
    name: SCHOLAR_TOOL_NAMES.propose,
    description: '提交待用户确认的科研记录新增或修改建议（不直接修改记录库）。更新前先调用 scholar_records_read 获取 baseRevision。不得将文献标为 understood、行动或事务标为 done、实验标为 succeeded、稿件标为 submitted 或 accepted。标准的核查日期 checkedAt 由用户填写，新版本须另建记录。',
    environment: 'independent',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'items'],
      properties: {
        summary: { type: 'string', minLength: 1, maxLength: SCHOLAR_PROPOSAL_LIMITS.summaryLength, description: '本次建议的简短总结' },
        rationale: { type: 'string', maxLength: SCHOLAR_PROPOSAL_LIMITS.rationaleLength, description: '依据与理由' },
        sourceRefs: {
          type: 'array',
          maxItems: SCHOLAR_PROPOSAL_LIMITS.sourceRefsPerProposal,
          items: {
            type: 'object',
            required: ['kind', 'id'],
            properties: {
              kind: { type: 'string', enum: [...RECORD_KINDS] },
              id: { type: 'string' },
            },
          },
          description: '本次建议所依据的来源记录引用',
        },
        items: {
          type: 'array',
          minItems: 1,
          maxItems: SCHOLAR_PROPOSAL_LIMITS.itemsPerProposal,
          items: {
            type: 'object',
            required: ['op', 'kind', 'summary', 'fields'],
            properties: {
              op: { type: 'string', enum: ['create', 'update'] },
              kind: { type: 'string', enum: [...RECORD_KINDS] },
              targetId: { type: 'string' },
              baseRevision: { type: 'integer', minimum: 0 },
              summary: { type: 'string', minLength: 1, maxLength: SCHOLAR_PROPOSAL_LIMITS.summaryLength },
              fields: { type: 'object' },
            },
          },
        },
      },
    },
    async execute(args) {
      const store = context.route.proposalStore
      if (!store) throw new ToolRefusal('当前宿主未启用科研建议存储')
      if (!isRecord(args)) throw new ToolRefusal('参数必须是对象')
      const summary = typeof args.summary === 'string' ? args.summary.trim() : ''
      if (!summary) throw new ToolRefusal('summary 不能为空')
      const rationale = typeof args.rationale === 'string' ? args.rationale.trim() : undefined
      const sourceRefs = parseSourceRefs(args.sourceRefs)
      const items = parseItems(args.items)
      try {
        const proposal = await store.create({ summary, ...(rationale ? { rationale } : {}), sourceRefs, items })
        return { proposal }
      } catch (error) {
        if (error instanceof Refusal) throw new ToolRefusal(error.message)
        throw error
      }
    },
    view(value) {
      return value
    },
    render(value) {
      const proposal = (value as { proposal: ScholarProposal }).proposal
      const lines = proposal.items.map((item) => `- [${item.op === 'create' ? '新建' : `更新 ${item.targetId ?? ''}`}] (${item.kind}) ${item.summary}`)
      return [{
        type: 'text',
        text: `已创建待确认建议 ${proposal.id}（共 ${String(proposal.items.length)} 项），未写入记录库；请用户在内联卡片或看板抽屉中勾选确认：\n${lines.join('\n')}`,
      }]
    },
  }
}

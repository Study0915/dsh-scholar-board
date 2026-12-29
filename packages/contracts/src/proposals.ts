/**
 * DSH 会话助手的科研建议契约（D9、D36）：只读检索工具与待确认写入建议工具。
 *
 * 助手永远不直接修改用户的共享记录；所有变更都先保存为带来源引用与 `baseRevision` 的建议，
 * 由用户在会话内联卡片或看板抽屉逐项勾选确认后原子写入。文献阅读阶段不得由 AI 自动标记为
 * `understood`，行动项与事务状态不得由 AI 自动标记为 `done`。
 */
import type { RecordKind, RecordRef } from './records'

/** 科研助手工具名；启动时随其他工具一次注册，避免会话中途变更工具表导致前缀缓存失效。 */
export const SCHOLAR_TOOL_NAMES = {
  read: 'scholar_records_read',
  propose: 'scholar_records_propose',
} as const

export const SCHOLAR_PROPOSAL_LIMITS = {
  proposals: 200,
  itemsPerProposal: 20,
  summaryLength: 240,
  rationaleLength: 500,
  sourceRefsPerProposal: 16,
} as const

export type ProposalOp = 'create' | 'update'
export type ProposalStatus = 'pending' | 'applied' | 'partial' | 'dismissed'
export type ProposalItemStatus = 'pending' | 'applied' | 'conflict' | 'skipped' | 'rejected'

export interface ProposalItem {
  index: number
  op: ProposalOp
  kind: RecordKind
  /** 更新已有记录时必填。 */
  targetId?: string
  /** 更新时用于并发校验的基线修订号。 */
  baseRevision?: number
  /** 给用户看的变更摘要。 */
  summary: string
  /** 建议写入或补全的字段；不得把文献标为 `understood` 或把行动/事务标为 `done`。 */
  fields: Record<string, unknown>
  /** 修改前对应字段的快照，用于聊天卡片内联 diff 展示。 */
  before?: Record<string, unknown>
  status: ProposalItemStatus
  error?: string
  appliedId?: string
}

export interface ScholarProposal {
  id: string
  createdAt: string
  updatedAt: string
  status: ProposalStatus
  summary: string
  rationale?: string
  sourceRefs: RecordRef[]
  items: ProposalItem[]
}

/**
 * 校验 AI 建议不能越权替用户判定完成或读懂（认知边界约束）。
 *
 * @param kind - 目标记录类型。
 * @param fields - 建议写入的字段。
 * @returns 违反边界时返回一句明确原因；合规返回 `undefined`。
 */
export function forbiddenProposalFieldReason(kind: RecordKind, fields: Record<string, unknown>): string | undefined {
  if (kind === 'standard' && fields.checkedAt !== undefined) {
    return '标准核查日期请在核对版本后手动填写或清除'
  }
  if (kind === 'literature' && fields.stage === 'understood') {
    return '助手不得自动将文献标记为「已理解」，请由你在阅读后手动切换'
  }
  if ((kind === 'action' || kind === 'chore') && fields.status === 'done') {
    return '助手不得自动将待办或事务标记为「已完成」，请由你亲自勾选完成'
  }
  if (kind === 'run' && fields.status === 'succeeded') {
    return '助手不得在未核实实测结果前将实验运行标记为「成功」'
  }
  if (kind === 'manuscript' && (fields.stage === 'accepted' || fields.stage === 'submitted')) {
    return '助手不得自动将稿件标记为「已投稿」或「已接收」'
  }
  return undefined
}

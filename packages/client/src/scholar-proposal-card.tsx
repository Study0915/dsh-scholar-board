/**
 * 会话内 `scholar_records_propose` 工具视图（D9、D36）：从工具结果 `meta.proposal` 渲染待确认建议，
 * 支持就地逐项勾选确认或忽略。会话重新打开后自动向宿主刷新最新审批状态。
 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { ScholarProposal, ToolViewProps } from '@dsh-scholar-board/contracts'
import { t } from './copy'
import { ProposalPanel } from './proposal-panel'

function proposalOf(meta: unknown): ScholarProposal | undefined {
  if (meta === null || typeof meta !== 'object') return undefined
  const raw = (meta as { proposal?: unknown }).proposal
  if (raw === null || typeof raw !== 'object') return undefined
  const candidate = raw as Partial<ScholarProposal>
  return typeof candidate.id === 'string' && Array.isArray(candidate.items) ? (candidate as ScholarProposal) : undefined
}

export function ScholarProposalCard({ phase, block }: ToolViewProps & { context?: unknown }): ReactNode {
  const initial = phase === 'result' ? proposalOf(block.meta) : undefined
  const [live, setLive] = useState<ScholarProposal | undefined>(initial)

  useEffect(() => {
    if (!initial) return
    let active = true
    setLive(initial)
    void fetch('api/widget-board/records/proposals')
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { proposals?: ScholarProposal[] } | null) => {
        if (!active || !Array.isArray(body?.proposals)) return
        const found = body.proposals.find((item) => item.id === initial.id)
        if (found) setLive(found)
      })
      .catch(() => {})
    return () => { active = false }
  }, [initial?.id])

  if (phase === 'result' && block.isError) {
    const text = block.content.filter((part) => part.type === 'text').map((part) => part.text ?? '').join('\n')
    return <p className="dsh-scholar-board-tool__note">{text || t('proposalTitle')}</p>
  }
  if (!live) {
    return <p className="dsh-scholar-board-tool__note" role="status">{t('proposalCreating')}</p>
  }
  return <ProposalPanel key={`${live.id}:${live.updatedAt}`} proposal={live} onUpdated={setLive} />
}

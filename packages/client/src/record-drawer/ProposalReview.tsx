/**
 * 看板待确认科研建议抽屉：与会话内审批卡片复用同一个 `ProposalPanel`，
 * 集中展示并处理来自 DSH 会话的所有待确认变更。
 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { ScholarProposal } from '@dsh-scholar-board/contracts'
import { t } from '../copy'
import { ProposalPanel } from '../proposal-panel'

export function ProposalReview({
  open,
  onClose,
  onCountChange,
}: {
  open: boolean
  onClose: () => void
  onCountChange: (pendingCount: number) => void
}): ReactNode {
  const [proposals, setProposals] = useState<ScholarProposal[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('api/widget-board/records/proposals')
      if (!res.ok) throw new Error(t('proposalLoadFailed'))
      const body = await res.json() as { proposals?: ScholarProposal[] }
      const list = Array.isArray(body.proposals) ? body.proposals : []
      setProposals(list)
      onCountChange(list.filter((p) => p.items.some((i) => i.status === 'pending')).length)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!open) return
    void load()
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const pending = proposals.filter((p) => p.items.some((i) => i.status === 'pending'))
  const handled = proposals.filter((p) => !p.items.some((i) => i.status === 'pending')).slice(0, 10)

  return (
    <div className="dsh-scholar-board__record-layer" style={{ inset: 0 }} role="dialog" aria-modal="true" aria-label={t('proposalTitle')}>
      <div className="dsh-scholar-board__record-backdrop" onClick={onClose} />
      <div className="dsh-scholar-board__record-panel" data-dsh-scholar-board-proposal-drawer="">
        <header className="dsh-scholar-board__drawer-header">
          <div className="dsh-scholar-board__drawer-header-left">
            <span className="dsh-scholar-board__drawer-kind">{t('proposalTitle')}</span>
          </div>
          <div className="dsh-scholar-board__drawer-header-actions">
            <button type="button" className="dsh-scholar-board__drawer-btn" disabled={loading} onClick={() => void load()}>
              {t('refresh')}
            </button>
            <button type="button" className="dsh-scholar-board__drawer-icon-btn" aria-label={t('cancel')} onClick={onClose}>
              ×
            </button>
          </div>
        </header>
        <div className="dsh-scholar-board__record-body">
          {error ? <p className="dsh-scholar-board__proposal-error" role="alert">{error}</p> : null}
          {loading && proposals.length === 0 ? <p className="dsh-scholar-board__drawer-hint">{t('loading')}</p> : null}
          {!loading && pending.length === 0 ? <p className="dsh-scholar-board__drawer-hint">{t('proposalEmpty')}</p> : null}
          {pending.map((proposal) => (
            <ProposalPanel
              key={proposal.id}
              proposal={proposal}
              onUpdated={(next) => {
                setProposals((prev) => {
                  const updated = prev.map((item) => (item.id === next.id ? next : item))
                  onCountChange(updated.filter((p) => p.items.some((i) => i.status === 'pending')).length)
                  return updated
                })
              }}
            />
          ))}
          {handled.length > 0 ? (
            <section className="dsh-scholar-board__drawer-section">
              <h4 className="dsh-scholar-board__drawer-section-title">{t('proposalHistory')}</h4>
              {handled.map((proposal) => (
                <ProposalPanel key={proposal.id} proposal={proposal} />
              ))}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}

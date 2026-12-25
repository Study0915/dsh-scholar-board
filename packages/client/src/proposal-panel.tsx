/**
 * 科研建议审阅组件：在 DSH 会话内联工具视图与看板右侧抽屉中共用，
 * 展示来源、依据、字段级 `before → after` 差异与逐项勾选确认/忽略。
 */
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { ProposalItem, ScholarProposal } from '@dsh-scholar-board/contracts'
import { isChinese, t } from './copy'

function formatVal(value: unknown): string {
  if (value === undefined) return '∅'
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function statusText(status: string): string {
  if (status === 'pending') return t('proposalPending')
  if (status === 'applied') return t('proposalApplied')
  if (status === 'partial') return t('proposalPartial')
  if (status === 'dismissed') return t('proposalDismissed')
  if (status === 'conflict') return t('proposalConflict')
  if (status === 'rejected') return t('proposalRejected')
  if (status === 'skipped') return t('proposalSkipped')
  return status
}

function renderDiffs(item: ProposalItem): ReactNode {
  const keys = Object.keys(item.fields)
  if (keys.length === 0) return null
  return (
    <div className="dsh-scholar-board__proposal-diffs">
      {keys.map((key) => {
        const hasBefore = item.before !== undefined && key in item.before
        return (
          <div key={key}>
            <span className="dsh-scholar-board__proposal-diff-key">{key}: </span>
            {hasBefore ? (
              <>
                <span className="dsh-scholar-board__proposal-diff-before">{formatVal(item.before?.[key])}</span>
                <span> → </span>
              </>
            ) : null}
            <span className="dsh-scholar-board__proposal-diff-after">{formatVal(item.fields[key])}</span>
          </div>
        )
      })}
    </div>
  )
}

export function ProposalPanel({
  proposal: initial,
  onUpdated,
}: {
  proposal: ScholarProposal
  onUpdated?: (next: ScholarProposal) => void
}): ReactNode {
  const [proposal, setProposal] = useState<ScholarProposal>(initial)
  const pendingIndices = useMemo(
    () => proposal.items.filter((item) => item.status === 'pending').map((item) => item.index),
    [proposal.items],
  )
  const [selected, setSelected] = useState<Set<number>>(() => new Set(pendingIndices))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const zh = isChinese()

  const toggle = (index: number, checked: boolean): void => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(index)
      else next.delete(index)
      return next
    })
  }

  const runAction = async (path: 'apply' | 'dismiss'): Promise<void> => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`api/widget-board/records/proposals/${encodeURIComponent(proposal.id)}/${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: path === 'apply' ? JSON.stringify({ selectedIndices: [...selected] }) : '{}',
      })
      const body = await res.json().catch(() => null) as { proposal?: ScholarProposal, error?: string } | null
      if (!res.ok || !body?.proposal) {
        throw new Error(body?.error || (zh ? '操作失败，请稍后重试' : 'Action failed, please retry'))
      }
      setProposal(body.proposal)
      setSelected(new Set(body.proposal.items.filter((item) => item.status === 'pending').map((item) => item.index)))
      onUpdated?.(body.proposal)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const canAct = proposal.status === 'pending' || proposal.status === 'partial'
  const hasPending = pendingIndices.length > 0

  return (
    <article className="dsh-scholar-board__proposal" data-dsh-scholar-board-proposal={proposal.id}>
      <header className="dsh-scholar-board__proposal-head">
        <h4 className="dsh-scholar-board__proposal-title">{proposal.summary}</h4>
        <span className="dsh-scholar-board__proposal-badge" data-status={proposal.status}>
          {statusText(proposal.status)}
        </span>
      </header>
      {proposal.rationale ? (
        <p className="dsh-scholar-board__proposal-rationale">{proposal.rationale}</p>
      ) : null}
      {proposal.sourceRefs.length > 0 ? (
        <p className="dsh-scholar-board__proposal-refs">
          {t('proposalSources')}{proposal.sourceRefs.map((ref) => `${ref.kind}:${ref.id}`).join('、')}
        </p>
      ) : null}
      <ul className="dsh-scholar-board__proposal-list">
        {proposal.items.map((item) => {
          const isPending = item.status === 'pending'
          const checked = selected.has(item.index)
          return (
            <li key={item.index} className="dsh-scholar-board__proposal-item">
              <div className="dsh-scholar-board__proposal-item-head">
                <label>
                  <input
                    type="checkbox"
                    checked={isPending ? checked : item.status === 'applied'}
                    disabled={!isPending || busy}
                    aria-label={item.summary}
                    onChange={(event) => toggle(item.index, event.target.checked)}
                  />
                  <span className="dsh-scholar-board__proposal-item-summary">{item.summary}</span>
                </label>
                <span className="dsh-scholar-board__proposal-kind">{item.op === 'create' ? t('proposalOpCreate') : t('proposalOpUpdate')} · {item.kind}</span>
                {item.status !== 'pending' ? (
                  <span className="dsh-scholar-board__proposal-badge" data-status={item.status}>
                    {statusText(item.status)}
                  </span>
                ) : null}
              </div>
              {renderDiffs(item)}
              {item.error ? <p className="dsh-scholar-board__proposal-error">{item.error}</p> : null}
            </li>
          )
        })}
      </ul>
      {error ? <p className="dsh-scholar-board__proposal-error" role="alert">{error}</p> : null}
      {canAct && hasPending ? (
        <div className="dsh-scholar-board__proposal-actions">
          <button
            type="button"
            className="dsh-scholar-board__drawer-btn"
            disabled={busy}
            onClick={() => void runAction('dismiss')}
          >
            {t('proposalDismiss')}
          </button>
          <button
            type="button"
            className="dsh-scholar-board__drawer-btn dsh-scholar-board__drawer-btn--primary"
            disabled={busy || selected.size === 0}
            onClick={() => void runAction('apply')}
          >
            {busy ? t('saving') : `${t('proposalConfirm')} (${String(selected.size)})`}
          </button>
        </div>
      ) : null}
    </article>
  )
}

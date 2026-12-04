import { useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Scale } from 'lucide-react'
import clsx from 'clsx'
import { useGet, usePost } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Button, Card, CopyableHex, EmptyState, KpiTile, PageHeader, Result, TxHashBadge } from '../../components/ui'
import { grams, n, when } from '../../lib/formatters'

const REPORT = '/api/reconciliation/report'

export function Reconciliation() {
  const role = useAuth((s) => s.user?.role)
  const canFix = role === 'TREASURY'
  const q = useGet<any>(REPORT)
  const sync = usePost((v) => `/api/reconciliation/holdings/${v._id}/sync`, [REPORT])
  const resolve = usePost((v) => `/api/reconciliation/orphans/${v._id}/resolve`, [REPORT])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [showAll, setShowAll] = useState(false)

  const holdings: any[] = q.data?.holdings ?? []
  const orphans: any[] = q.data?.orphans ?? []
  const rows = showAll ? holdings : holdings.filter((h) => !h.matches)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Treasury"
        title="Reconciliation"
        sub="The blockchain is the source of truth for who owns gold. This page compares it with the app's database and shows anything that went out of sync."
        right={
          <Button variant="secondary" size="md" onClick={() => q.refetch()} loading={q.isFetching}>
            <RefreshCw size={14} /> Re-check
          </Button>
        }
      />

      {q.isError ? (
        <Card>
          <EmptyState icon={<AlertTriangle size={18} />} title="Could not run the check" sub={(q.error as Error).message} />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiTile label="Wallets checked" value={q.isLoading ? '…' : String(holdings.length)} icon={<Scale size={17} />} />
            <KpiTile
              label="Balances out of sync"
              value={q.isLoading ? '…' : String(q.data?.mismatches ?? 0)}
              icon={q.data?.mismatches ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
              tone={q.data?.mismatches ? 'amber' : 'green'}
            />
            <KpiTile
              label="Orphaned blockchain transactions"
              value={q.isLoading ? '…' : String(orphans.length)}
              hint="Sent on-chain but the app failed to save them"
              icon={orphans.length ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
              tone={orphans.length ? 'red' : 'green'}
            />
          </div>

          <Card
            noPadding
            title="Balances: blockchain vs app"
            headerRight={
              <button type="button" onClick={() => setShowAll((v) => !v)} className="cursor-pointer text-xs font-semibold text-brand-blue hover:underline">
                {showAll ? 'Show only differences' : `Show all ${holdings.length}`}
              </button>
            }
          >
            {q.isLoading ? (
              <div className="space-y-2 p-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-10 animate-pulse rounded-lg bg-inset" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="p-5">
                <EmptyState icon={<CheckCircle2 size={18} />} title="Everything matches" sub="Every wallet's balance in the app equals its balance on the blockchain." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="whitespace-nowrap bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
                    <tr>
                      <th className="px-5 py-2.5">Account</th>
                      <th className="px-3 py-2.5 text-right">On blockchain</th>
                      <th className="px-3 py-2.5 text-right">In app</th>
                      <th className="px-3 py-2.5 text-right">Difference</th>
                      <th className="px-5 py-2.5 text-right">{canFix ? 'Fix' : ''}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle">
                    {rows.map((h) => (
                      <tr key={h.user_id}>
                        <td className="px-5 py-2.5">
                          <p className="font-semibold text-ink">{h.email}</p>
                          <p className="text-[11.5px] text-subtle">
                            {String(h.role).replaceAll('_', ' ').toLowerCase()} · <CopyableHex value={h.wallet} />
                          </p>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-ink">{grams(h.chain_grams)}</td>
                        <td className="num px-3 py-2.5 text-right text-ink">{grams(h.db_grams)}</td>
                        <td className={clsx('num px-3 py-2.5 text-right font-semibold', h.matches ? 'text-ok' : 'text-bad')}>
                          {h.matches ? 'Match' : `${n(h.difference) > 0 ? '+' : ''}${grams(h.difference)}`}
                        </td>
                        <td className="px-5 py-2.5 text-right">
                          {canFix && !h.matches && (
                            <Button size="sm" variant="secondary" loading={sync.isPending && sync.variables?._id === h.user_id} onClick={() => sync.mutate({ _id: h.user_id })}>
                              Use blockchain balance
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="px-5 pb-4">
              <Result m={sync} successTitle="App balance updated from the blockchain" />
            </div>
          </Card>

          <Card title="Orphaned blockchain transactions" subtitle="Written to the blockchain, but the app's save failed afterwards">
            {orphans.length === 0 ? (
              <EmptyState icon={<CheckCircle2 size={18} />} title="None" sub="Every blockchain transaction was saved by the app." />
            ) : (
              <ul className="space-y-3">
                {orphans.map((o) => (
                  <li key={o.tx_hash} className="rounded-xl border border-bad/25 bg-[var(--gp-danger-tint-row)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <TxHashBadge hash={o.tx_hash} />
                      <span className="text-[12px] text-subtle">{when(o.recorded_at)}</span>
                    </div>
                    {o.error && <p className="mt-2 font-mono text-[11.5px] text-[var(--gp-danger-ink)]">{o.error}</p>}
                    {canFix && (
                      <div className="mt-3 flex gap-2">
                        <input
                          value={notes[o.tx_hash] ?? ''}
                          onChange={(e) => setNotes({ ...notes, [o.tx_hash]: e.target.value })}
                          placeholder="What was done to fix it"
                          aria-label="Resolution note"
                          className="h-9 flex-1 rounded-lg border border-line-strong bg-paper px-3 text-[13px]"
                        />
                        <Button size="sm" disabled={(notes[o.tx_hash] ?? '').trim().length < 3} onClick={() => resolve.mutate({ _id: o.tx_hash, note: notes[o.tx_hash] })}>
                          Mark resolved
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <Result m={resolve} successTitle="Marked as resolved" />
            </div>
          </Card>
        </>
      )}
    </div>
  )
}

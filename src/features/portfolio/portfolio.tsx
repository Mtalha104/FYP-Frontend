import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Flame, Landmark, Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import clsx from 'clsx'
import { KPIS, useGet } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Card, EmptyState, PageHeader, Pager, Segmented, TxHashBadge } from '../../components/ui'
import { grams, n, pkr, when } from '../../lib/formatters'

const ME = '/api/portfolio/me'
const PAGE = 6
type Filter = 'all' | 'BUY' | 'P2P_TRANSFER' | 'REDEEM'

export function Portfolio() {
  const userId = useAuth((s) => s.user?.id)
  const p = useGet(ME)
  const kpis = useGet(KPIS).data

  const balance = n(p.data?.igld_balance_grams)
  const rate = n(p.data?.current_rate_pkr_per_gram) || n(kpis?.live_pkr_per_gram)
  const value = n(p.data?.current_value_pkr) || balance * rate
  const costBasis = n(p.data?.cost_basis_pkr)
  const realized = n(p.data?.realized_pnl_pkr)
  const pnl = p.data?.unrealized_pnl_pkr != null ? n(p.data.unrealized_pnl_pkr) : value - costBasis
  const pnlPct = costBasis > 0 ? (pnl / costBasis) * 100 : 0
  const txs: any[] = Array.isArray(p.data?.transactions) ? p.data.transactions : []

  const totals = useMemo(() => {
    const t = { BUY: 0, P2P_TRANSFER: 0, REDEEM: 0 } as Record<string, number>
    txs.forEach((x) => (t[x.tx_type] = (t[x.tx_type] ?? 0) + n(x.grams)))
    return t
  }, [txs])

  // Price simulator
  const [target, setTarget] = useState<number | null>(null)
  const min = Math.round((rate || 30000) * 0.7)
  const max = Math.round((rate || 30000) * 1.5)
  const sim = target ?? Math.round((rate || 30000) * 1.1)
  const simGross = balance * sim
  const simFee = simGross > 100 ? Math.max(simGross * 0.005, 100) : 0
  const simNet = Math.max(0, simGross - simFee)
  const simGain = simNet - value

  // Statement
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(0)
  const rows = filter === 'all' ? txs : txs.filter((t) => t.tx_type === filter)
  const pageCount = Math.ceil(rows.length / PAGE)
  const visible = rows.slice(page * PAGE, page * PAGE + PAGE)
  const count = (f: Filter) => (f === 'all' ? txs.length : txs.filter((t) => t.tx_type === f).length)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your gold"
        title="Portfolio"
        sub="Your balance, gains and full transaction history."
        right={
          <div className="flex gap-2">
            <Link to="/app/trade" className="inline-flex h-10 items-center gap-2 rounded-xl bg-forest px-4 text-[13px] font-semibold text-white hover:bg-forest-hover">
              <Plus size={15} /> Buy or send
            </Link>
            <Link to="/app/settlement" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-paper px-4 text-[13px] font-semibold text-forest hover:bg-raised">
              <Landmark size={15} /> Cash out
            </Link>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Value hero */}
        <div className="gp-hero-tile gp-hero-glow flex flex-col justify-between rounded-2xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[12px] text-[var(--gp-brand-on-dark)]">Total value</p>
              <p className="num mt-1 font-display text-[36px] font-bold leading-none tracking-tight text-white">{pkr(value)}</p>
              <span
                className={clsx(
                  'mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold',
                  pnl >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/15 text-red-300',
                )}
              >
                {pnl >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {pnl >= 0 ? '+' : ''}
                {pkr(pnl)} ({pnl >= 0 ? '+' : ''}
                {pnlPct.toFixed(2)}%) on gold you hold
              </span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-right">
              <p className="text-[11px] text-white/55">You own</p>
              <p className="num font-display text-[20px] font-bold text-gold-bright">{grams(balance)}</p>
              <p className="text-[11px] text-white/45">{(balance / 11.664).toFixed(3)} tola</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Cost of gold held', pkr(costBasis)],
              ['Cash-out gains', `${realized >= 0 ? '+' : ''}${pkr(realized)}`],
              ['Bought', grams(totals.BUY)],
              ['Cashed out', grams(totals.REDEEM)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                <p className="text-[11px] text-white/55">{k}</p>
                <p className="num mt-0.5 truncate text-[14px] font-semibold text-white">{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Simulator */}
        <Card className="lg:col-span-5" title="What if the price changes?" subtitle="See what your gold would pay out">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-muted">Gold price per gram</span>
            <b className="num font-display text-[16px] text-ink">{pkr(sim)}</b>
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={100}
            value={sim}
            onChange={(e) => setTarget(Number(e.target.value))}
            aria-label="Gold price per gram"
            className="gp-range mt-3"
            style={{ ['--p' as any]: `${((sim - min) / (max - min)) * 100}%` }}
          />
          <div className="mt-1.5 flex justify-between text-[11.5px] text-subtle">
            <span>Today {pkr(rate)}</span>
            <button type="button" onClick={() => setTarget(rate)} className="cursor-pointer font-semibold text-forest hover:underline">
              Reset
            </button>
          </div>
          <dl className="mt-4 space-y-1.5 rounded-xl bg-raised p-4 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted">Your {grams(balance)}</dt>
              <dd className="num text-ink">{pkr(simGross)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Cash-out fee (0.5%)</dt>
              <dd className="num text-muted">− {pkr(simFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-[13.5px]">
              <dt className="font-semibold text-ink">You'd receive</dt>
              <dd className="num font-bold text-ink">{pkr(simNet)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Change vs. today</dt>
              <dd className={clsx('num font-semibold', simGain >= 0 ? 'text-ok' : 'text-bad')}>
                {simGain >= 0 ? '+' : ''}
                {pkr(simGain)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Statement */}
      <Card noPadding>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle px-5 py-4 sm:px-6">
          <h3 className="font-display text-[15px] font-bold text-ink">Statement</h3>
          <Segmented
            value={filter}
            onChange={(f) => {
              setFilter(f)
              setPage(0)
            }}
            options={[
              { value: 'all', label: 'All', count: count('all') },
              { value: 'BUY', label: 'Bought', count: count('BUY') },
              { value: 'P2P_TRANSFER', label: 'Transfers', count: count('P2P_TRANSFER') },
              { value: 'REDEEM', label: 'Cashed out', count: count('REDEEM') },
            ]}
          />
        </div>

        {p.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-inset" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Wallet size={18} />}
              title="No transactions here yet"
              sub="Buy your first gram of gold — you can start from Rs. 1,000."
              action={
                <Link to="/app/trade" className="inline-flex h-9 items-center rounded-lg bg-forest px-4 text-[13px] font-semibold text-white">
                  Buy gold
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="whitespace-nowrap bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
                <tr>
                  <th className="px-5 py-2.5 sm:px-6">Transaction</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Gold</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="hidden px-3 py-2.5 text-right md:table-cell">Price / g</th>
                  <th className="px-5 py-2.5 text-right sm:px-6">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {visible.map((t, i) => {
                  const out = t.tx_type === 'REDEEM' || (t.tx_type === 'P2P_TRANSFER' && t.from_user_id === userId)
                  const meta =
                    t.tx_type === 'BUY'
                      ? { l: 'Bought gold', I: ArrowDownLeft, c: 'bg-[var(--gp-success-tint)] text-ok' }
                      : t.tx_type === 'REDEEM'
                        ? { l: 'Cashed out to bank', I: Flame, c: 'bg-[var(--gp-warning-tint)] text-warn' }
                        : out
                          ? { l: 'Sent gold', I: ArrowUpRight, c: 'bg-inset text-muted' }
                          : { l: 'Received gold', I: ArrowLeftRight, c: 'bg-[var(--gp-brand-tint)] text-forest' }
                  return (
                    <tr key={t.id ?? i} className="hover:bg-raised/60">
                      <td className="px-5 py-2.5 sm:px-6">
                        <span className="flex items-center gap-3">
                          <span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-full', meta.c)}>
                            <meta.I size={15} />
                          </span>
                          <span className="font-semibold text-ink">{meta.l}</span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-subtle">{when(t.created_at)}</td>
                      <td className={clsx('num whitespace-nowrap px-3 py-2.5 text-right font-semibold', out ? 'text-ink' : 'text-ok')}>
                        {out ? '−' : '+'}
                        {grams(t.grams)}
                      </td>
                      <td className="num whitespace-nowrap px-3 py-2.5 text-right text-ink">{n(t.pkr_amount) > 0 ? pkr(t.pkr_amount) : '—'}</td>
                      <td className="num hidden whitespace-nowrap px-3 py-2.5 text-right text-subtle md:table-cell">{pkr(t.rate_pkr_per_gram)}</td>
                      <td className="px-5 py-2.5 text-right sm:px-6">{t.tx_hash ? <TxHashBadge hash={t.tx_hash} /> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pageCount={pageCount} total={rows.length} onPage={setPage} label="transactions" />
      </Card>
    </div>
  )
}

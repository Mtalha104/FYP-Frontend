import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Flame,
  IdCard,
  Landmark,
  Plus,
  Send,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import clsx from 'clsx'
import { KPIS, useGet } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Card, CopyableHex, EmptyState, KpiTile, Tag, TxHashBadge } from '../../components/ui'
import { grams, n, pkr, when } from '../../lib/formatters'
import { ActionLink, Greeting } from './shared'

const TX_META: Record<string, { label: string; icon: typeof Plus }> = {
  BUY: { label: 'Bought gold', icon: Plus },
  P2P_TRANSFER: { label: 'Transfer', icon: Send },
  REDEEM: { label: 'Cashed out to bank', icon: Flame },
}

export function InvestorHome() {
  const user = useAuth((s) => s.user)
  const p = useGet('/api/portfolio/me')
  const me = useGet('/api/iam/me')
  const k = useGet(KPIS).data

  const balance = n(p.data?.igld_balance_grams)
  const value = n(p.data?.current_value_pkr)
  const invested = n(p.data?.cost_basis_pkr)
  const realized = n(p.data?.realized_pnl_pkr)
  const rate = n(p.data?.current_rate_pkr_per_gram)
  const pnl = p.data?.unrealized_pnl_pkr != null ? n(p.data.unrealized_pnl_pkr) : value - invested
  const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0
  const kyc = String(me.data?.kyc_status ?? 'NOT_SUBMITTED')
  const txs: any[] = Array.isArray(p.data?.transactions) ? p.data.transactions : []
  const backing = n(k?.backing_ratio_percent)

  // Running gram balance reconstructed from history (oldest → newest)
  const series = useMemo(() => {
    const sorted = [...txs].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    const signed = sorted.map((t) => {
      const g = n(t.grams)
      const out = t.tx_type === 'REDEEM' || (t.tx_type === 'P2P_TRANSFER' && t.from_user_id === user?.id)
      return out ? -g : g
    })
    const total = signed.reduce((a, b) => a + b, 0)
    let run = balance - total
    const pts = [{ i: 'Start', g: Number(Math.max(run, 0).toFixed(4)) }]
    signed.forEach((d, idx) => {
      run += d
      pts.push({ i: `#${idx + 1}`, g: Number(Math.max(run, 0).toFixed(4)) })
    })
    return pts
  }, [txs, balance, user?.id])

  return (
    <div className="space-y-6">
      <Greeting
        sub="Here's where your vaulted gold stands today."
        right={
          <div className="flex flex-wrap gap-2">
            <ActionLink to="/app/trade">
              <Plus size={15} /> Buy gold
            </ActionLink>
            <ActionLink to="/app/settlement" variant="secondary">
              <Landmark size={15} /> Cash out
            </ActionLink>
          </div>
        }
      />

      {kyc !== 'APPROVED' && (
        <Link
          to="/app/kyc"
          className="group flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--gp-accent-gold-border)] bg-gold-soft p-4 transition-shadow hover:shadow-[var(--gp-shadow-hover)] sm:p-5"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-paper text-gold-deep ring-1 ring-[var(--gp-accent-gold-border)]">
            <IdCard size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-bold text-ink">
              {kyc === 'PENDING' ? 'Your identity is being reviewed' : 'Verify your identity to start buying gold'}
            </p>
            <p className="text-[13px] text-muted">
              {kyc === 'PENDING'
                ? 'A compliance officer is checking your documents. You will be able to trade once approved.'
                : 'Add your CNIC, bank IBAN and wallet. It takes about two minutes.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest">
            {kyc === 'PENDING' ? 'View status' : 'Start verification'}
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Balance hero */}
        <div className="gp-hero-tile gp-hero-glow flex min-w-0 flex-col justify-between rounded-2xl p-6 sm:p-7 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-[var(--gp-brand-on-dark)]">Total gold value</p>
              <p className="num mt-1 font-display text-[38px] font-bold leading-none tracking-tight text-white sm:text-[44px]">
                {p.isLoading ? '—' : pkr(value)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                <span
                  className={clsx(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold',
                    pnl >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/15 text-red-300',
                  )}
                >
                  {pnl >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {pnl >= 0 ? '+' : ''}
                  {pkr(pnl)} ({pnl >= 0 ? '+' : ''}
                  {pnlPct.toFixed(2)}%)
                </span>
                <span className="text-[var(--gp-brand-on-dark)]">on gold you hold</span>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-right">
              <p className="text-[11px] text-[var(--gp-brand-on-dark)]">You own</p>
              <p className="num font-display text-[22px] font-bold text-gold-bright">{grams(balance)}</p>
              <p className="text-[11px] text-white/50">of 24K vaulted gold</p>
            </div>
          </div>

          <div className="mt-6 h-[120px] w-full min-w-0">
            {series.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="invBal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E2B54C" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#E2B54C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.2)' }}
                    contentStyle={{ background: '#061A33', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, fontSize: 12, color: '#fff' }}
                    labelStyle={{ color: '#A9BCD6' }}
                    formatter={(v: any) => [grams(v), 'Balance']}
                  />
                  <Area type="monotone" dataKey="g" stroke="#E2B54C" strokeWidth={2} fill="url(#invBal)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-white/15 text-[13px] text-white/50">
                Your balance history will appear after your first purchase.
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <ActionLink to="/app/trade" variant="gold">
              <Plus size={15} /> Buy
            </ActionLink>
            <ActionLink to="/app/trade" variant="glass">
              <Send size={14} /> Send
            </ActionLink>
            <ActionLink to="/app/settlement" variant="glass">
              <Landmark size={14} /> Cash out
            </ActionLink>
            <ActionLink to="/app/portfolio" variant="glass">
              <Wallet size={14} /> Statement
            </ActionLink>
          </div>
        </div>

        {/* Side column */}
        <div className="grid gap-5 lg:col-span-4">
          <KpiTile
            label="Today's 24K gold price"
            value={`${pkr(rate || k?.live_pkr_per_gram)}`}
            hint="per gram · set by Amanat Treasury"
            icon={<TrendingUp size={17} />}
            tone="gold"
          />
          <Card className="flex flex-col justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--gp-success-tint)] text-ok">
                <ShieldCheck size={19} />
              </span>
              <div>
                <p className="font-display text-[14.5px] font-bold text-ink">Your gold is fully backed</p>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  Every gram you own is matched by physical 24K gold held in an audited vault.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-raised px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted">Vault backing</span>
              <b className="num font-semibold text-ok">{backing ? `${Math.min(backing, 999).toFixed(0)}%` : '—'}</b>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card
          className="lg:col-span-8"
          title="Recent transactions"
          headerRight={
            <Link to="/app/portfolio" className="text-xs font-semibold text-brand-blue hover:underline">
              Full statement
            </Link>
          }
        >
          {p.isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-inset" />
              ))}
            </div>
          ) : txs.length === 0 ? (
            <EmptyState
              icon={<Wallet size={18} />}
              title="No transactions yet"
              sub="Buy your first gram of gold to get started."
              action={<ActionLink to="/app/trade">Buy gold</ActionLink>}
            />
          ) : (
            <ul className="-my-1 divide-y divide-line-subtle">
              {txs.slice(0, 6).map((t) => {
                const meta = TX_META[t.tx_type] ?? { label: t.tx_type, icon: Plus }
                const outgoing = t.tx_type === 'REDEEM' || (t.tx_type === 'P2P_TRANSFER' && t.from_user_id === user?.id)
                const label =
                  t.tx_type === 'P2P_TRANSFER' ? (outgoing ? 'Sent gold' : 'Received gold') : meta.label
                const Icon = t.tx_type === 'P2P_TRANSFER' ? (outgoing ? ArrowUpRight : ArrowDownLeft) : meta.icon
                return (
                  <li key={t.id} className="flex items-center gap-3.5 py-3">
                    <span
                      className={clsx(
                        'grid h-10 w-10 shrink-0 place-items-center rounded-full',
                        outgoing ? 'bg-inset text-muted' : 'bg-[var(--gp-success-tint)] text-ok',
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-ink">{label}</p>
                      <p className="text-[11.5px] text-subtle">
                        {when(t.created_at)} · @ {pkr(t.rate_pkr_per_gram)}/g
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={clsx('num text-[13.5px] font-semibold', outgoing ? 'text-ink' : 'text-ok')}>
                        {outgoing ? '−' : '+'}
                        {grams(t.grams)}
                      </p>
                      {n(t.pkr_amount) > 0 && <p className="num text-[11.5px] text-subtle">{pkr(t.pkr_amount)}</p>}
                    </div>
                    <span className="hidden md:block">{t.tx_hash && <TxHashBadge hash={t.tx_hash} />}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-4" title="Your account">
          <dl className="space-y-3.5 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Identity</dt>
              <dd>
                {kyc === 'APPROVED' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-ok">
                    <BadgeCheck size={15} /> Verified
                  </span>
                ) : (
                  <Tag v={kyc} />
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Cost of gold held</dt>
              <dd className="num font-semibold text-ink">{pkr(invested)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Cash-out gains</dt>
              <dd className={realized >= 0 ? 'num font-semibold text-ok' : 'num font-semibold text-bad'}>
                {realized >= 0 ? '+' : ''}
                {pkr(realized)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Payout bank</dt>
              <dd className="num truncate font-mono text-[12px] text-ink">
                {me.data?.iban ? `•••• ${String(me.data.iban).slice(-4)}` : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Wallet</dt>
              <dd className="text-ink">
                <CopyableHex value={me.data?.wallet_address} />
              </dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-line-subtle pt-4">
            <Link to="/app/kyc" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:text-brand-blue">
              Manage identity & bank details <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}

import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  FileCheck2,
  Gauge,
  IdCard,
  Landmark,
  Layers,
  Plus,
  Scale,
  ShieldCheck,
  Snowflake,
  TrendingUp,
  Users,
  Vault,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { KPIS, useGet } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Card, EmptyState, KpiTile, ProgressBar, Tag } from '../../components/ui'
import { grams, intFmt, n, pkr, when } from '../../lib/formatters'
import { ActionLink, ActivityFeed, Greeting, HeroStat, QueueRow, ReserveRing } from './shared'

const useReserves = () => {
  const q = useGet(KPIS)
  const k = q.data
  const verified = n(k?.total_verified_vault_grams)
  const minted = n(k?.total_minted_igld_grams)
  const rate = n(k?.live_pkr_per_gram)
  return {
    q,
    verified,
    minted,
    free: Math.max(0, verified - minted),
    rate,
    backing: n(k?.backing_ratio_percent),
    valuation: verified * rate,
    logs: (k?.recent_audit_txs ?? []) as any[],
  }
}

const Skeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-12 animate-pulse rounded-xl bg-inset" />
    ))}
  </div>
)

const ViewAll = ({ to, label = 'View all' }: { to: string; label?: string }) => (
  <Link to={to} className="text-xs font-semibold text-brand-blue hover:underline">
    {label}
  </Link>
)

/* ------------------------------------------------------------------ */
/* MAKER — vault intake officer                                        */
/* ------------------------------------------------------------------ */
export function MakerHome() {
  const user = useAuth((s) => s.user)
  const r = useReserves()
  const barsQ = useGet<any[]>('/api/custody/bars')
  const bars = Array.isArray(barsQ.data) ? barsQ.data : []
  const mine = bars.filter((b) => b.registered_by === user?.id)
  const pending = bars.filter((b) => b.status === 'PENDING_VERIFICATION')
  const rejected = mine.filter((b) => b.status === 'REJECTED')
  const accepted = mine.filter((b) => b.status !== 'PENDING_VERIFICATION' && b.status !== 'REJECTED')
  const mineFine = mine.reduce((a, b) => a + n(b.fine_weight_grams), 0)

  return (
    <div className="space-y-6">
      <Greeting
        sub="Register incoming gold bars and track them through compliance verification."
        right={
          <ActionLink to="/app/vault/new-bar">
            <Plus size={15} /> Register new bar
          </ActionLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Bars you registered" value={intFmt(mine.length)} hint={`${grams(mineFine)} fine gold`} icon={<Vault size={17} />} />
        <KpiTile label="Awaiting verification" value={intFmt(pending.length)} hint="With the compliance checker" icon={<Clock size={17} />} tone="amber" />
        <KpiTile label="Accepted into vault" value={intFmt(accepted.length)} hint="Verified, minted or redeemed" icon={<CheckCircle2 size={17} />} tone="green" />
        <KpiTile label="Rejected" value={intFmt(rejected.length)} hint={rejected.length ? 'Review and re-submit' : 'Nothing to fix'} icon={<AlertTriangle size={17} />} tone="red" />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card
          className="lg:col-span-8"
          title="Recently registered bars"
          subtitle="Latest intake across the vault"
          headerRight={<ViewAll to="/app/vault/inventory" label="Open registry" />}
          noPadding
        >
          {barsQ.isLoading ? (
            <div className="p-5">
              <Skeleton />
            </div>
          ) : bars.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={<Vault size={18} />} title="No bars registered yet" action={<ActionLink to="/app/vault/new-bar">Register first bar</ActionLink>} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
                  <tr>
                    <th className="px-6 py-3">Serial</th>
                    <th className="px-4 py-3 text-right">Fine weight</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {bars.slice(0, 6).map((b) => (
                    <tr key={b.id} className="hover:bg-raised/70">
                      <td className="px-6 py-3.5 font-mono text-[12.5px] font-medium text-ink">{b.serial_number}</td>
                      <td className="num px-4 py-3.5 text-right font-semibold text-ink">{grams(b.fine_weight_grams)}</td>
                      <td className="px-4 py-3.5">
                        <Tag v={b.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right text-subtle">{when(b.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-5 lg:col-span-4">
          <Card title="Intake checklist">
            <ul className="space-y-3 text-[13px]">
              {[
                ['Weigh the bar', 'Record gross weight in grams'],
                ['Confirm purity', 'Select the assayed karat / fineness'],
                ['Attach assay certificate', 'PDF is fingerprinted automatically'],
                ['Submit for verification', 'A checker independently reviews it'],
              ].map(([t, s], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--gp-brand-tint)] text-[11px] font-bold text-forest">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-ink">{t}</p>
                    <p className="text-xs text-subtle">{s}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <KpiTile label="Total verified vault gold" value={grams(r.verified)} hint="Across all custodians" icon={<Layers size={17} />} accent />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* CHECKER — compliance & dual control                                  */
/* ------------------------------------------------------------------ */
export function CheckerHome() {
  const r = useReserves()
  const barsQ = useGet<any[]>('/api/custody/bars')
  const kycQ = useGet<any[]>('/api/iam/users?kyc_status=PENDING')
  const casesQ = useGet<any[]>('/api/succession/cases')
  const pendingBars = (Array.isArray(barsQ.data) ? barsQ.data : []).filter((b) => b.status === 'PENDING_VERIFICATION')
  const pendingKyc = Array.isArray(kycQ.data) ? kycQ.data : []
  const openCases = (Array.isArray(casesQ.data) ? casesQ.data : []).filter((c) => c.status !== 'EXECUTED' && c.status !== 'REJECTED')
  const total = pendingBars.length + pendingKyc.length

  return (
    <div className="space-y-6">
      <Greeting
        sub={
          total > 0 ? (
            <>
              You have <b className="font-semibold text-ink">{total} item{total === 1 ? '' : 's'}</b> waiting for your review.
            </>
          ) : (
            'Your review queues are clear. Nice work.'
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiTile label="KYC applications" value={intFmt(pendingKyc.length)} hint="Investors waiting for approval" icon={<IdCard size={17} />} tone={pendingKyc.length ? 'amber' : 'green'} />
        <KpiTile label="Bars to verify" value={intFmt(pendingBars.length)} hint={grams(pendingBars.reduce((a, b) => a + n(b.fine_weight_grams), 0))} icon={<FileCheck2 size={17} />} tone={pendingBars.length ? 'amber' : 'green'} />
        <KpiTile label="Open succession cases" value={intFmt(openCases.length)} hint="Under Shariah oversight" icon={<Scale size={17} />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="KYC approvals" subtitle="Oldest first" headerRight={<ViewAll to="/app/admin/kyc" label="Open queue" />}>
          {kycQ.isLoading ? (
            <Skeleton />
          ) : pendingKyc.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={18} />} title="All caught up" sub="No investor is waiting for identity approval." />
          ) : (
            <div className="-mx-2 divide-y divide-line-subtle">
              {pendingKyc.slice(0, 5).map((u) => (
                <QueueRow
                  key={u.id}
                  to="/app/admin/kyc"
                  icon={<Users size={16} />}
                  title={u.full_name}
                  meta={`${u.email} · CNIC ${u.cnic ?? '—'}`}
                  right={<Tag v="PENDING" />}
                />
              ))}
            </div>
          )}
        </Card>

        <Card title="Bar verifications" subtitle="Dual-control review" headerRight={<ViewAll to="/app/vault/checker-queue" label="Open queue" />}>
          {barsQ.isLoading ? (
            <Skeleton />
          ) : pendingBars.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={18} />} title="No bars waiting" sub="New intake from the vault will appear here." />
          ) : (
            <div className="-mx-2 divide-y divide-line-subtle">
              {pendingBars.slice(0, 5).map((b) => (
                <QueueRow
                  key={b.id}
                  to="/app/vault/checker-queue"
                  icon={<Vault size={16} />}
                  title={<span className="font-mono text-[13px]">{b.serial_number}</span>}
                  meta={`${grams(b.fine_weight_grams)} fine · submitted ${when(b.created_at)}`}
                  right={b.assay_doc_hash ? <span className="hidden rounded-full bg-[var(--gp-success-tint)] px-2 py-0.5 text-[11px] font-semibold text-ok sm:inline">Assay attached</span> : null}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <ActivityFeed items={r.logs} loading={r.q.isLoading} title="Recent compliance activity" />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* TREASURY — pricing, issuance, settlement                            */
/* ------------------------------------------------------------------ */
export function TreasuryHome() {
  const r = useReserves()
  const settleQ = useGet<any[]>('/api/settlement/redemptions')
  const mintsQ = useGet<any[]>('/api/tokenization/mints?limit=200')
  const rateQ = useGet('/api/lookups/gold-rate')
  const vouchers = Array.isArray(settleQ.data) ? settleQ.data : []
  const toClear = vouchers.filter((v) => v.status === 'BURNED_ON_CHAIN')
  const toClearPkr = toClear.reduce((a, v) => a + n(v.net_pkr_payout), 0)
  const mints = Array.isArray(mintsQ.data) ? mintsQ.data : []
  const utilisation = r.verified > 0 ? (r.minted / r.verified) * 100 : 0

  const mintSeries = useMemo(
    () =>
      [...mints]
        .reverse()
        .slice(-10)
        .map((m) => ({ k: `Bar ${m.gold_bar_id}`, g: Number(n(m.minted_grams).toFixed(2)) })),
    [mints],
  )

  return (
    <div className="space-y-6">
      <Greeting
        sub="Reserves, pricing and settlements at a glance."
        right={
          <div className="flex flex-wrap gap-2">
            <ActionLink to="/app/tokenization">
              <Coins size={15} /> Mint IGLD
            </ActionLink>
            <ActionLink to="/app/treasury/oracle" variant="secondary">
              <TrendingUp size={15} /> Update rate
            </ActionLink>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="gp-hero-tile gp-hero-glow rounded-2xl p-6 sm:p-7 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-[var(--gp-brand-on-dark)]">Vault reserve valuation</p>
              <p className="num mt-1 font-display text-[36px] font-bold leading-none tracking-tight text-white">{pkr(r.valuation)}</p>
              <p className="mt-2 text-[12.5px] text-[var(--gp-brand-on-dark)]">
                {grams(r.verified)} verified 24K @ {pkr(r.rate)}/g
              </p>
            </div>
            <span
              className={
                r.backing >= 100 || r.minted === 0
                  ? 'rounded-full bg-emerald-400/15 px-3 py-1 text-[12px] font-semibold text-emerald-300'
                  : 'rounded-full bg-red-400/15 px-3 py-1 text-[12px] font-semibold text-red-300'
              }
            >
              {r.backing >= 100 || r.minted === 0 ? 'Fully backed' : 'Parity alert'}
            </span>
          </div>
          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[150px_1fr]">
            <div className="mx-auto">
              <ReserveRing
                minted={r.minted}
                free={r.free}
                label={
                  <div>
                    <p className="text-[10.5px] text-[var(--gp-brand-on-dark)]">Backing</p>
                    <p className="num font-display text-[20px] font-bold text-white">{r.backing.toFixed(0)}%</p>
                  </div>
                }
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <HeroStat label="IGLD in circulation" value={grams(r.minted)} dot="#E2B54C" />
              <HeroStat label="Unminted capacity" value={grams(r.free)} dot="#4F7FD6" />
              <div className="sm:col-span-2">
                <ProgressBar value={utilisation} />
                <p className="mt-1.5 text-[11.5px] text-[var(--gp-brand-on-dark)]">{utilisation.toFixed(1)}% of verified reserves tokenized</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:col-span-4">
          <KpiTile
            label="Current 24K rate"
            value={pkr(rateQ.data?.pkr_per_gram ?? r.rate)}
            hint={rateQ.data?.effective_at ? `per gram · updated ${when(rateQ.data.effective_at)}` : 'per gram'}
            icon={<Gauge size={17} />}
            tone="gold"
          />
          <KpiTile
            label="Vouchers to clear"
            value={intFmt(toClear.length)}
            hint={toClear.length ? `${pkr(toClearPkr)} owed to investors` : 'No payouts outstanding'}
            icon={<Landmark size={17} />}
            tone={toClear.length ? 'amber' : 'green'}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7" title="Bank payouts awaiting clearance" headerRight={<ViewAll to="/app/settlement" label="Open settlements" />}>
          {settleQ.isLoading ? (
            <Skeleton />
          ) : toClear.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={18} />} title="All payouts cleared" sub="New redemption vouchers will appear here." />
          ) : (
            <div className="-mx-2 divide-y divide-line-subtle">
              {toClear.slice(0, 5).map((v) => (
                <QueueRow
                  key={v.id}
                  to="/app/settlement"
                  icon={<Landmark size={16} />}
                  title={<span className="font-mono text-[12.5px]">{v.voucher_number}</span>}
                  meta={`${grams(v.grams_redeemed)} · ${v.bank_code} •••• ${String(v.iban ?? '').slice(-4)}`}
                  right={<b className="num text-[13.5px] font-semibold text-ink">{pkr(v.net_pkr_payout)}</b>}
                />
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5" title="Recent issuance" subtitle="Grams minted per batch" headerRight={<ViewAll to="/app/tokenization" />}>
          {mintSeries.length === 0 ? (
            <EmptyState icon={<Coins size={18} />} title="Nothing minted yet" />
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mintSeries} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EEF0F3" />
                  <XAxis dataKey="k" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#F3F7FD' }} contentStyle={{ borderRadius: 10, border: '1px solid #E6E8EC', fontSize: 12 }} formatter={(v: any) => [grams(v), 'Minted']} />
                  <Bar dataKey="g" radius={[6, 6, 0, 0]} maxBarSize={34}>
                    {mintSeries.map((_, i) => (
                      <Cell key={i} fill={i === mintSeries.length - 1 ? '#C9972B' : '#0B2545'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* SHARIAH — succession & Islamic compliance                           */
/* ------------------------------------------------------------------ */
export function ShariahHome() {
  const r = useReserves()
  const casesQ = useGet<any[]>('/api/succession/cases')
  const cases = Array.isArray(casesQ.data) ? casesQ.data : []
  const by = (s: string) => cases.filter((c) => c.status === s)
  const open = cases.filter((c) => c.status !== 'EXECUTED' && c.status !== 'REJECTED')
  const estateGrams = open.reduce((a, c) => a + n(c.total_estate_grams), 0)
  const backed = r.backing >= 100 || r.minted === 0

  const checks = [
    { ok: backed, title: 'Every token is backed by physical gold', sub: `${r.backing.toFixed(0)}% reserve coverage` },
    { ok: true, title: 'No interest (riba) in any product', sub: 'Returns come only from gold price movement' },
    { ok: true, title: 'Ownership is real and identifiable', sub: 'Each gram maps to a serialised, assayed bar' },
    { ok: true, title: 'Inheritance follows Islamic shares', sub: 'Fixed shares from Surah An-Nisa (4:11–12)' },
  ]

  return (
    <div className="space-y-6">
      <Greeting
        sub="Handle inheritance cases and confirm the platform stays Shariah-compliant."
        right={
          <ActionLink to="/app/succession">
            <Scale size={15} /> Open inheritance
          </ActionLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Open cases" value={intFmt(open.length)} hint={`${grams(estateGrams)} waiting to be shared`} icon={<Scale size={17} />} />
        <KpiTile label="Accounts paused" value={intFmt(by('FROZEN').length)} hint="Waiting to share with heirs" icon={<Snowflake size={17} />} tone="amber" />
        <KpiTile label="Shared with heirs" value={intFmt(by('EXECUTED').length)} hint="Completed cases" icon={<CheckCircle2 size={17} />} tone="green" />
        <KpiTile label="Reserve backing" value={`${r.backing.toFixed(0)}%`} hint={`${grams(r.verified)} in vault`} icon={<ShieldCheck size={17} />} tone={backed ? 'green' : 'red'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7" title="Inheritance cases" headerRight={<ViewAll to="/app/succession" />}>
          {casesQ.isLoading ? (
            <Skeleton />
          ) : cases.length === 0 ? (
            <EmptyState
              icon={<Scale size={18} />}
              title="No inheritance cases"
              sub="When an investor passes away, open a case to pause their account and share their gold with their heirs."
              action={<ActionLink to="/app/succession">Start a case</ActionLink>}
            />
          ) : (
            <div className="-mx-2 divide-y divide-line-subtle">
              {cases.slice(0, 6).map((c) => (
                <QueueRow
                  key={c.id}
                  to="/app/succession"
                  icon={<Users size={16} />}
                  title={`Case #${c.id} · investor ${c.deceased_user_id}`}
                  meta={`${grams(c.total_estate_grams)} · ${c.heirs?.length ?? 0} heirs · opened ${when(c.created_at)}`}
                  right={<Tag v={c.status} />}
                />
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5" title="Compliance checklist" subtitle="Live status of core Shariah principles">
          <ul className="space-y-3.5">
            {checks.map((c) => (
              <li key={c.title} className="flex gap-3">
                <span className={c.ok ? 'mt-0.5 text-ok' : 'mt-0.5 text-bad'}>
                  {c.ok ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{c.title}</p>
                  <p className="text-xs text-subtle">{c.sub}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/app/succession" search={{ tab: 'rules' } as any} className="mt-5 inline-flex items-center gap-1.5 border-t border-line-subtle pt-4 text-[13px] font-semibold text-forest hover:text-brand-blue">
            Inheritance rules &amp; fatwa <ArrowRight size={14} />
          </Link>
        </Card>
      </div>

      <ActivityFeed
        items={r.logs}
        loading={r.q.isLoading}
        title="Recent activity"
        viewAllTo={null}
        filter={(t) => /succession|custody|tokenization/i.test(String(t.module))}
      />
    </div>
  )
}

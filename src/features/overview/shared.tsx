import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Activity, ArrowRight, Coins, Landmark, Scale, ShieldCheck, TrendingUp, Vault } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import clsx from 'clsx'
import { Card, EmptyState, TxHashBadge } from '../../components/ui'
import { actionLabel, when } from '../../lib/formatters'
import { useAuth } from '../../store/auth-store'

export const firstName = (name?: string) => (name ?? '').replace(/\s*\(.*\)\s*/, '').trim().split(/\s+/)[0] || 'there'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** Personal page header used at the top of every dashboard. */
export function Greeting({ sub, right }: { sub: ReactNode; right?: ReactNode }) {
  const user = useAuth((s) => s.user)
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="gp-eyebrow mb-1.5">{todayLabel()}</p>
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[30px]">
          {greeting()}, {firstName(user?.name)}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[14px] text-muted">{sub}</p>
      </div>
      {right}
    </div>
  )
}

/** Primary / secondary link-buttons. */
export function ActionLink({
  to,
  children,
  variant = 'primary',
  className,
}: {
  to: string
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'gold' | 'glass'
  className?: string
}) {
  return (
    <Link
      to={to}
      className={clsx(
        'inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-all',
        variant === 'primary' && 'bg-forest text-white shadow-[0_1px_2px_rgba(11,37,69,0.2)] hover:bg-forest-hover hover:shadow-[var(--gp-shadow-hover)]',
        variant === 'secondary' && 'border border-line-strong bg-paper text-forest hover:border-forest/40 hover:bg-[var(--gp-brand-tint-alt)]',
        variant === 'gold' && 'text-[#2E2104] shadow-[0_6px_16px_-8px_rgba(156,112,25,0.8)] hover:brightness-105',
        variant === 'glass' && 'border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/15',
        className,
      )}
      style={variant === 'gold' ? { background: 'var(--gp-gradient-gold)' } : undefined}
    >
      {children}
    </Link>
  )
}

/** A row in a work queue (pending KYC, bars, vouchers…). */
export function QueueRow({
  icon,
  title,
  meta,
  right,
  to,
}: {
  icon: ReactNode
  title: ReactNode
  meta?: ReactNode
  right?: ReactNode
  to?: string
}) {
  const inner = (
    <div className="flex items-center gap-3.5 px-1 py-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-raised text-forest ring-1 ring-line">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-semibold text-ink">{title}</p>
        {meta && <p className="truncate text-xs text-subtle">{meta}</p>}
      </div>
      {right}
      {to && <ArrowRight size={15} className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" />}
    </div>
  )
  return to ? (
    <Link to={to} className="group block rounded-xl px-2 transition-colors hover:bg-raised">
      {inner}
    </Link>
  ) : (
    <div className="px-2">{inner}</div>
  )
}

const moduleIcon = (mod: string) => {
  const m = mod.toLowerCase()
  if (m.includes('custody')) return Vault
  if (m.includes('token')) return Coins
  if (m.includes('succession')) return Scale
  if (m.includes('settle')) return Landmark
  if (m.includes('iam')) return ShieldCheck
  if (m.includes('portfolio')) return TrendingUp
  return Activity
}

/** Recent audit events (staff dashboards). */
export function ActivityFeed({
  items,
  loading,
  filter,
  limit = 6,
  title = 'Recent activity',
  viewAllTo = '/app/audit',
}: {
  items: any[]
  loading?: boolean
  filter?: (t: any) => boolean
  limit?: number
  title?: string
  viewAllTo?: string | null
}) {
  const rows = (filter ? items.filter(filter) : items).slice(0, limit)
  return (
    <Card
      title={title}
      headerRight={
        viewAllTo ? (
          <Link to={viewAllTo} className="text-xs font-semibold text-brand-blue hover:underline">
            View all
          </Link>
        ) : undefined
      }
    >
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-inset" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Activity size={18} />} title="No activity yet" sub="Actions you and your team take will show up here." />
      ) : (
        <ul className="-my-1 divide-y divide-line-subtle">
          {rows.map((t) => {
            const Icon = moduleIcon(String(t.module ?? ''))
            return (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-raised text-forest ring-1 ring-line">
                  <Icon size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold capitalize text-ink">{actionLabel(t.action).toLowerCase()}</p>
                  <p className="truncate text-[11.5px] text-subtle">
                    {t.actor_email ?? 'system'} · {when(t.created_at)}
                  </p>
                </div>
                {t.tx_hash && <TxHashBadge hash={t.tx_hash} />}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/** Donut ring showing minted vs free reserve. */
export function ReserveRing({
  minted,
  free,
  label,
  size = 150,
}: {
  minted: number
  free: number
  label: ReactNode
  size?: number
}) {
  const data =
    minted + free <= 0
      ? [{ v: 1, c: 'rgba(255,255,255,0.12)' }]
      : [
          { v: Math.max(minted, 0.0001), c: '#E2B54C' },
          { v: Math.max(free, 0.0001), c: '#4F7FD6' },
        ]
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="v" innerRadius={size * 0.36} outerRadius={size * 0.48} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.c} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{label}</div>
    </div>
  )
}

/** Small stat inside a dark hero. */
export const HeroStat = ({ label, value, dot }: { label: ReactNode; value: ReactNode; dot?: string }) => (
  <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
    <p className="flex items-center gap-1.5 text-[11.5px] text-[var(--gp-brand-on-dark)]">
      {dot && <span className="h-2 w-2 rounded-full" style={{ background: dot }} />}
      {label}
    </p>
    <p className="num mt-0.5 font-display text-[17px] font-bold text-white">{value}</p>
  </div>
)

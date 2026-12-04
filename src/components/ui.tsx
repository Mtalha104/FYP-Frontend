import clsx from 'clsx'
import { useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Loader2,
} from 'lucide-react'
import { shortHash } from '../lib/formatters'
import { AmanatLogo } from './logo'
import { inspectTxHash } from '../lib/navigation'

export const BrandMark = ({
  className,
  size = 36,
  onDark = false,
}: {
  className?: string
  size?: number
  onDark?: boolean
}) => <AmanatLogo size={size} tone={onDark ? 'dark' : 'light'} className={clsx('shrink-0', className)} />

export const Chip = ({
  children,
  solid = false,
  className,
}: {
  children: ReactNode
  solid?: boolean
  className?: string
}) => (
  <span className={clsx('gp-chip', solid && 'gp-chip-solid', className)}>
    {children}
  </span>
)

export const Card = ({
  className,
  tone = 'paper',
  title,
  subtitle,
  chip,
  headerRight,
  footer,
  noPadding = false,
  children,
}: {
  className?: string
  tone?: 'paper' | 'forest' | 'ink'
  title?: ReactNode
  subtitle?: ReactNode
  chip?: ReactNode
  headerRight?: ReactNode
  footer?: ReactNode
  noPadding?: boolean
  children: ReactNode
}) => {
  const hasCustomBg = /\bbg-/.test(className ?? '')
  const hasCustomBorder = /\bborder-(?!t\b|b\b|l\b|r\b|x\b|y\b)/.test(className ?? '')
  const toneCls =
    tone === 'forest'
      ? 'gp-hero-tile border-transparent text-white'
      : tone === 'ink'
        ? 'gp-hero-tile gp-hero-glow border-transparent text-white'
        : clsx(
            !hasCustomBorder && 'border-line',
            !hasCustomBg && 'bg-paper',
            'shadow-[var(--gp-shadow-card)]',
          )

  const hasStructuredChrome = Boolean(title || footer || noPadding)

  if (!hasStructuredChrome) {
    return (
      <div className={clsx('rounded-2xl border p-5', toneCls, className)}>
        {children}
      </div>
    )
  }

  return (
    <div className={clsx('overflow-hidden rounded-2xl border', toneCls, className)}>
      {title && (
        <div
          className={clsx(
            'flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6',
            tone === 'paper' ? 'border-line-subtle bg-paper' : 'border-white/12',
          )}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3
                className={clsx(
                  'font-display text-[15px] font-bold tracking-tight',
                  tone === 'paper' ? 'text-ink' : 'text-white',
                )}
              >
                {title}
              </h3>
              {chip}
            </div>
            {subtitle && (
              <p
                className={clsx(
                  'mt-0.5 text-xs',
                  tone === 'paper' ? 'text-muted' : 'text-white/75',
                )}
              >
                {subtitle}
              </p>
            )}
          </div>
          {headerRight}
        </div>
      )}
      <div className={clsx(!noPadding && 'p-5 sm:p-6')}>{children}</div>
      {footer && (
        <div
          className={clsx(
            'border-t px-6 py-3.5 text-xs',
            tone === 'paper'
              ? 'border-line bg-raised text-muted'
              : 'border-white/12 bg-white/5 text-white/80',
          )}
        >
          {footer}
        </div>
      )}
    </div>
  )
}

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'text'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export function Button({
  variant = 'primary',
  size = 'lg',
  loading = false,
  className,
  children,
  disabled,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}) {
  const sizeCls = {
    sm: 'h-[32px] px-3 text-xs rounded-[9px]',
    md: 'h-[40px] px-4 text-[13px] rounded-[10px]',
    lg: 'h-[42px] px-5 text-[13.5px] rounded-[10px]',
    xl: 'h-[46px] px-6 text-[14px] rounded-xl',
    '2xl': 'h-[48px] w-full px-6 text-[14px] rounded-xl',
  }[size]

  const variantCls = {
    primary:
      'bg-forest text-white border border-forest shadow-[0_1px_2px_rgba(11,37,69,0.2)] hover:bg-forest-hover hover:border-forest-hover hover:shadow-[var(--gp-shadow-hover)] active:bg-forest-deep',
    secondary:
      'bg-paper text-forest border border-line-strong hover:border-brand-blue hover:bg-[var(--gp-brand-tint)]',
    success:
      'bg-ok text-white border border-ok shadow-[0_1px_2px_rgba(14,122,85,0.25)] hover:bg-[var(--gp-success-hover)] hover:border-[var(--gp-success-hover)]',
    danger:
      'bg-paper text-bad border border-bad hover:bg-[var(--gp-danger-tint)]',
    ghost:
      'bg-paper text-body border border-line hover:border-line-strong hover:bg-raised',
    text: 'bg-transparent border border-transparent text-forest hover:text-brand-blue h-[32px] px-2.5',
  }[variant]

  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-semibold whitespace-nowrap transition-all duration-150 disabled:cursor-not-allowed disabled:border-inset disabled:bg-inset disabled:text-[var(--gp-ink-disabled)]',
        variant !== 'text' && sizeCls,
        variantCls,
        className,
      )}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  )
}

export const KpiTile = ({
  label,
  value,
  hint,
  accent,
  icon,
  tone = 'navy',
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  accent?: boolean
  icon?: ReactNode
  tone?: 'navy' | 'gold' | 'green' | 'amber' | 'red'
}) => {
  const iconTone = {
    navy: 'bg-[var(--gp-brand-tint)] text-forest',
    gold: 'bg-gold-soft text-gold-deep',
    green: 'bg-[var(--gp-success-tint)] text-ok',
    amber: 'bg-[var(--gp-warning-tint)] text-warn',
    red: 'bg-[var(--gp-danger-tint)] text-bad',
  }[tone]
  return (
    <div
      className={clsx(
        'flex flex-col justify-between rounded-2xl border p-5 transition-shadow',
        accent
          ? 'gp-hero-tile gp-hero-glow border-transparent'
          : 'border-line bg-paper shadow-[var(--gp-shadow-card)] hover:shadow-[var(--gp-shadow-hover)]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={clsx('text-[12.5px] font-medium', accent ? 'text-[var(--gp-brand-on-dark)]' : 'text-subtle')}>
          {label}
        </p>
        {icon && (
          <span
            className={clsx(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
              accent ? 'bg-white/10 text-gold-bright' : iconTone,
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p
          className={clsx(
            'num font-display text-[26px] font-bold leading-tight tracking-tight',
            accent ? 'text-white' : 'text-ink',
          )}
        >
          {value}
        </p>
        {hint && (
          <div className={clsx('mt-1 text-xs', accent ? 'text-[var(--gp-brand-on-dark)]' : 'text-muted')}>{hint}</div>
        )}
      </div>
    </div>
  )
}

/** Dark navy feature tile with a big figure (balances, totals). */
export const HeroTile = ({
  eyebrow,
  figure,
  sub,
  right,
  glow = false,
  className,
  children,
}: {
  eyebrow?: ReactNode
  figure: ReactNode
  sub?: ReactNode
  right?: ReactNode
  glow?: boolean
  className?: string
  children?: ReactNode
}) => (
  <div className={clsx('gp-hero-tile rounded-2xl p-6', glow && 'gp-hero-glow', className)}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gold-bright">{eyebrow}</p>
        )}
        <p className="num mt-1.5 font-display text-[30px] font-bold leading-tight tracking-tight text-white">
          {figure}
        </p>
        {sub && <p className="mt-1 text-[13px] text-[var(--gp-brand-on-dark)]">{sub}</p>}
      </div>
      {right}
    </div>
    {children && <div className="mt-5">{children}</div>}
  </div>
)

/** Vertical step list with done / active / pending states. */
export type StepItem = {
  title: ReactNode
  subtitle?: ReactNode
  state: 'done' | 'active' | 'pending'
  onClick?: () => void
}

export function StepList({ steps }: { steps: StepItem[] }) {
  return (
    <ol className="relative space-y-1">
      {steps.map((s, i) => {
        const last = i === steps.length - 1
        const body = (
          <div
            className={clsx(
              'relative flex gap-3.5 rounded-xl px-2 py-2.5 text-left',
              s.onClick && 'cursor-pointer transition-colors hover:bg-raised',
              s.state === 'active' && 'bg-[var(--gp-brand-tint-alt)]',
            )}
          >
            {!last && (
              <span
                aria-hidden="true"
                className={clsx(
                  'absolute left-[22px] top-[38px] h-[calc(100%-26px)] w-px',
                  s.state === 'done' ? 'bg-ok/40' : 'bg-line-strong',
                )}
              />
            )}
            <span
              className={clsx(
                'relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold',
                s.state === 'done' && 'bg-ok text-white',
                s.state === 'active' && 'bg-forest text-white ring-4 ring-[var(--gp-brand-tint)]',
                s.state === 'pending' && 'border border-line-strong bg-paper text-subtle',
              )}
            >
              {s.state === 'done' ? <Check size={13} strokeWidth={3} /> : i + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={clsx('text-[13.5px] font-semibold', s.state === 'pending' ? 'text-muted' : 'text-ink')}>
                {s.title}
              </p>
              {s.subtitle && <p className="mt-0.5 text-xs text-subtle">{s.subtitle}</p>}
            </div>
            {s.onClick && <ArrowRight size={14} className="ml-auto mt-1.5 shrink-0 text-subtle" />}
          </div>
        )
        return (
          <li key={i}>
            {s.onClick ? (
              <button type="button" onClick={s.onClick} className="block w-full">
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Friendly empty state. */
export const EmptyState = ({
  icon,
  title,
  sub,
  action,
}: {
  icon?: ReactNode
  title: ReactNode
  sub?: ReactNode
  action?: ReactNode
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-raised/60 px-6 py-10 text-center">
    {icon && (
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-paper text-subtle shadow-[var(--gp-shadow-card)]">
        {icon}
      </span>
    )}
    <p className="font-display text-sm font-bold text-ink">{title}</p>
    {sub && <p className="mt-1 max-w-sm text-xs text-muted">{sub}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

/**
 * Horizontal Workflow Sequence Stepper — shows the logged-in user's exact 1 -> 2 -> 3 -> 4 sequence
 */
export type WorkflowStep = {
  step: number
  label: string
  description?: string
  to?: string
  status: 'completed' | 'current' | 'upcoming'
  badge?: number
}

export function WorkflowStepper({ steps }: { steps: WorkflowStep[] }) {
  return (
    <nav
      aria-label="Role workflow sequence"
      className="rounded-[14px] border border-line bg-paper p-3.5 shadow-[var(--gp-shadow-card)]"
    >
      <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => {
          const isCurrent = s.status === 'current'
          const isDone = s.status === 'completed'
          const inner = (
            <div
              className={clsx(
                'flex h-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
                isCurrent
                  ? 'border-brand-blue bg-[var(--gp-brand-tint-alt)] shadow-[inset_3px_0_0_var(--gp-brand-blue)]'
                  : isDone
                    ? 'border-line bg-paper hover:bg-raised'
                    : 'border-line/70 bg-raised/50 text-muted hover:bg-raised',
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={clsx(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold',
                    isCurrent
                      ? 'bg-forest text-white'
                      : isDone
                        ? 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)]'
                        : 'bg-inset text-muted',
                  )}
                >
                  {isDone ? <Check size={13} strokeWidth={3} /> : s.step}
                </span>
                <div className="min-w-0">
                  <p className={clsx('truncate text-[13px] font-bold', isCurrent ? 'text-ink' : 'text-body')}>
                    {s.label}
                  </p>
                  {s.description && (
                    <p className="truncate text-[11px] text-muted">{s.description}</p>
                  )}
                </div>
              </div>
              {typeof s.badge === 'number' && s.badge > 0 && (
                <span className="gp-badge-num shrink-0">{s.badge}</span>
              )}
            </div>
          )

          return (
            <li key={s.step}>
              {s.to ? (
                <Link to={s.to} className="block h-full">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export const ProgressBar = ({
  value,
  label,
  rightLabel,
  className,
}: {
  value: number
  label?: ReactNode
  rightLabel?: ReactNode
  className?: string
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  return (
    <div className={className}>
      {(label || rightLabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-muted">{label}</span>
          <span className="num font-mono font-semibold text-ink">{rightLabel}</span>
        </div>
      )}
      <div
        className="gp-progress"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ width: `${clamped.toFixed(1)}%` }} />
      </div>
    </div>
  )
}

export function TxHashBadge({
  hash,
  onInspect,
}: {
  hash: string
  onInspect?: (hash: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(hash)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  const handleInspect = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onInspect) onInspect(hash)
    else inspectTxHash(hash)
  }
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-raised font-mono text-xs tabular-nums text-forest transition-colors hover:border-brand-blue">
      <button
        type="button"
        onClick={handleInspect}
        title={`Inspect on-chain lifecycle (${hash})`}
        className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-left font-medium hover:text-brand-blue"
      >
        <span>{shortHash(hash)}</span>
        <ArrowUpRight size={12} className="shrink-0 text-brand-blue" />
      </button>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy full transaction hash"
        aria-label="Copy transaction hash"
        className="cursor-pointer border-l border-line px-1.5 py-1 text-muted hover:text-ink"
      >
        {copied ? <Check size={11} className="text-ok" /> : <Copy size={11} />}
      </button>
    </span>
  )
}

export function CopyableHex({
  value,
  full = false,
  className,
}: {
  value?: string | null
  full?: boolean
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="text-muted">—</span>
  const copy = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(value)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy ${value}`}
      className={clsx(
        'inline-flex max-w-full cursor-pointer items-center gap-1.5 font-mono text-xs tabular-nums transition-colors hover:text-brand-blue',
        className,
      )}
    >
      <span className={full ? 'break-all text-left' : 'truncate'}>
        {full ? value : shortHash(value)}
      </span>
      {copied ? (
        <Check size={11} className="shrink-0 text-ok" />
      ) : (
        <Copy size={11} className="shrink-0 opacity-70" />
      )}
    </button>
  )
}

export const PageHeader = ({
  eyebrow,
  title,
  sub,
  right,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      {eyebrow && <p className="gp-eyebrow mb-1.5 !text-gold-deep">{eyebrow}</p>}
      <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">{title}</h1>
      {sub && <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted">{sub}</p>}
    </div>
    {right}
  </div>
)

export function Field({
  label,
  help,
  error,
  className,
  ...p
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string
  help?: ReactNode
  error?: ReactNode
}) {
  const isFile = p.type === 'file'
  return (
    <label className={clsx('grid gap-1.5', className)}>
      <span className="text-[12.5px] font-medium text-body">{label}</span>
      <input
        {...p}
        aria-invalid={Boolean(error) || undefined}
        className={clsx(
          'w-full rounded-[10px] border bg-paper text-[13.5px] text-ink transition-colors placeholder:text-[var(--gp-ink-faint)] hover:border-line-strong',
          isFile
            ? 'cursor-pointer px-3 py-2 text-xs file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[var(--gp-brand-tint)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest'
            : 'h-[42px] px-3.5',
          error ? 'border-bad' : 'border-line-strong',
        )}
      />
      {error ? (
        <span className="text-[11.5px] font-semibold text-bad">{error}</span>
      ) : help ? (
        <span className="text-[11.5px] text-muted">{help}</span>
      ) : null}
    </label>
  )
}

const TONE: Record<string, 'ok' | 'warn' | 'bad' | 'info'> = {
  CONFIRMED: 'ok',
  COMPLETED: 'ok',
  ONLINE: 'ok',
  VERIFIED: 'ok',
  APPROVED: 'ok',
  CLEARED: 'ok',
  EXECUTED: 'ok',
  MINTED: 'ok',
  FINALIZED: 'ok',
  BUY: 'ok',
  UNVERIFIED: 'warn',
  OFFLINE: 'warn',
  PENDING: 'warn',
  BURNED: 'warn',
  REVERTED: 'bad',
  REJECTED: 'bad',
  FAILED: 'bad',
  FROZEN: 'bad',
}

export function Tag({ v }: { v?: string }) {
  const t = Object.entries(TONE).find(([k]) => (v ?? '').toUpperCase().includes(k))?.[1] ?? 'info'
  const c = {
    ok: 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)] border-ok/20',
    warn: 'bg-[var(--gp-warning-tint)] text-[var(--gp-warning-ink)] border-warn/25',
    bad: 'bg-[var(--gp-danger-tint)] text-[var(--gp-danger-ink)] border-bad/25',
    info: 'bg-[var(--gp-info-tint)] text-[var(--gp-info-ink)] border-info/20',
  }[t]

  const Icon = t === 'ok' ? CheckCircle2 : t === 'warn' ? Clock : t === 'bad' ? AlertCircle : Info

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize whitespace-nowrap',
        c,
      )}
    >
      <Icon size={11} className="shrink-0" aria-hidden="true" />
      <span>{(v ?? '—').replaceAll('_', ' ').toLowerCase()}</span>
    </span>
  )
}

export function DataTable({
  cols,
  data,
  empty = 'No records found.',
  error,
  loading = false,
}: {
  cols: [string, (r: any) => ReactNode][]
  data: any[]
  empty?: string
  error?: unknown
  loading?: boolean
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-bad/25 bg-[var(--gp-danger-tint)] p-4 text-sm text-[var(--gp-danger-ink)]"
      >
        <AlertCircle size={17} className="mt-0.5 shrink-0" />
        <div>
          <b className="block font-bold">Unable to load records</b>
          <span>{(error as Error).message}</span>
        </div>
      </div>
    )
  }

  const isFailedRow = (r: any) => {
    const s = String(r?.status ?? '').toUpperCase()
    return s.includes('REJECTED') || s.includes('FAILED') || s.includes('REVERTED')
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-paper shadow-[var(--gp-shadow-card)]">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead className="border-b border-line bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
          <tr>
            {cols.map(([h], idx) => (
              <th key={`${h}-${idx}`} className="whitespace-nowrap px-5 py-3.5">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-subtle">
          {loading ? (
            [0, 1, 2].map((row) => (
              <tr key={`sk-${row}`}>
                {cols.map((_, ci) => (
                  <td key={ci} className="px-5 py-4">
                    <div className="h-4 w-24 animate-pulse rounded bg-inset" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={cols.length} className="px-6 py-10 text-center text-sm text-muted">
                {empty}
              </td>
            </tr>
          ) : (
            data.map((r, i) => {
              const failed = isFailedRow(r)
              return (
                <tr
                  key={r.id ?? r.tx_hash ?? i}
                  className={clsx(
                    'transition-colors hover:bg-raised/80',
                    failed && 'bg-[var(--gp-danger-tint-row)]',
                  )}
                >
                  {cols.map(([h, f], ci) => (
                    <td
                      key={`${h}-${ci}`}
                      className={clsx(
                        'num px-5 py-3.5 text-body',
                        failed && ci === 0 && 'shadow-[inset_3px_0_0_var(--gp-danger)]',
                      )}
                    >
                      {f(r)}
                    </td>
                  ))}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}

export const Result = ({
  m,
  successTitle = 'Transaction completed',
  nextStep,
}: {
  m: { isError: boolean; isSuccess: boolean; error: unknown; data?: any }
  successTitle?: string
  nextStep?: { label: string; to: string }
}) => {
  if (m.isError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-bad/25 bg-[var(--gp-danger-tint)] px-4 py-3.5 text-[13px] text-[var(--gp-danger-ink)]"
      >
        <AlertCircle size={16} className="mt-0.5 shrink-0" />
        <div>
          <b className="block font-bold">Request failed</b>
          <span>{(m.error as Error).message}</span>
        </div>
      </div>
    )
  }

  if (m.isSuccess) {
    const hash =
      m.data?.tx_hash ??
      m.data?.burn_tx_hash ??
      m.data?.execution_tx_hash ??
      m.data?.freeze_tx_hash ??
      m.data?.kyc_tx_hash
    return (
      <div className="space-y-2.5 rounded-xl border border-ok/25 bg-[var(--gp-success-tint)] px-4 py-3.5 text-[13px] text-[var(--gp-success-ink)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <b className="font-bold">{successTitle}</b>
          </div>
          {hash && <TxHashBadge hash={hash} />}
        </div>
        {nextStep && (
          <div className="border-t border-ok/15 pt-2">
            <Link
              to={nextStep.to}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:underline"
            >
              <span>Next step: {nextStep.label}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        )}
      </div>
    )
  }

  return null
}

export function Select({
  label,
  help,
  children,
  className,
  ...p
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; help?: ReactNode }) {
  return (
    <label className={clsx('grid gap-1.5', className)}>
      <span className="text-[12.5px] font-medium text-body">{label}</span>
      <select
        {...p}
        className="h-[42px] w-full cursor-pointer rounded-[10px] border border-line-strong bg-paper px-3.5 text-[13.5px] text-ink transition-colors hover:border-brand-blue"
      >
        {children}
      </select>
      {help && <span className="text-[11.5px] text-muted">{help}</span>}
    </label>
  )
}

/** Segmented tabs (filters, modes). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; count?: number }[]
  className?: string
}) {
  return (
    <div role="tablist" className={clsx('inline-flex flex-wrap gap-1 rounded-xl bg-inset p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition-all',
            value === o.value ? 'bg-paper text-ink shadow-[var(--gp-shadow-card)]' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
          {typeof o.count === 'number' && (
            <span className={clsx('rounded-full px-1.5 text-[10.5px]', value === o.value ? 'bg-inset text-muted' : 'text-subtle')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

/** Simple previous / next pager. */
export function Pager({
  page,
  pageCount,
  total,
  onPage,
  label = 'items',
}: {
  page: number
  pageCount: number
  total: number
  onPage: (p: number) => void
  label?: string
}) {
  if (pageCount <= 1) return null
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line-subtle px-5 py-3 text-[12.5px] text-subtle">
      <span>
        Page {page + 1} of {pageCount} · {total} {label}
      </span>
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
          className="h-8 cursor-pointer rounded-lg border border-line px-3 font-semibold text-ink hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= pageCount - 1}
          onClick={() => onPage(page + 1)}
          className="h-8 cursor-pointer rounded-lg border border-line px-3 font-semibold text-ink hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  )
}

/** Urdu tagline: "Your gold, our trust". */
export const URDU_TAGLINE = 'آپ کا سونا، ہماری امانت'
export const UrduTagline = ({ className }: { className?: string }) => (
  <span lang="ur" dir="rtl" className={clsx('font-urdu', className)}>
    {URDU_TAGLINE}
  </span>
)

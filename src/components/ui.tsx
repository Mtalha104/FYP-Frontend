import clsx from 'clsx'
import { useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { shortHash } from '../lib/formatters'
import { inspectTxHash } from '../lib/navigation'

export const Card = ({
  className,
  tone = 'paper',
  children,
}: {
  className?: string
  tone?: 'paper' | 'forest' | 'ink'
  children: ReactNode
}) => {
  const hasCustomBg = /\bbg-/.test(className ?? '')
  const hasCustomBorder = /\bborder-(?!t\b|b\b|l\b|r\b|x\b|y\b)/.test(className ?? '')
  const toneCls =
    tone === 'forest'
      ? 'border-forest bg-forest text-white'
      : tone === 'ink'
        ? 'border-forest bg-ink text-white'
        : clsx(!hasCustomBorder && 'border-line', !hasCustomBg && 'bg-paper')
  return (
    <div className={clsx('rounded-[14px] border p-5 shadow-[0_1px_0_rgba(11,31,26,.04)]', toneCls, className)}>
      {children}
    </div>
  )
}

export function Button({
  variant = 'primary',
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) {
  return (
    <button
      {...p}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50',
        variant === 'primary'
          ? 'bg-gold text-ink hover:bg-gold-deep hover:text-white'
          : 'border border-line text-body hover:bg-ivory',
        className,
      )}
    />
  )
}

export const KpiTile = ({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: ReactNode
  hint?: string
  accent?: boolean
}) => (
  <Card tone={accent ? 'forest' : 'paper'}>
    <p className={clsx('text-xs uppercase tracking-wider', accent ? 'text-gold-soft' : 'text-muted')}>{label}</p>
    <p className="num mt-2 font-display text-3xl">{value}</p>
    {hint && <p className={clsx('mt-1 text-xs', accent ? 'text-white/60' : 'text-muted')}>{hint}</p>}
  </Card>
)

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
    <span className="inline-flex items-center rounded-md border border-line bg-ivory font-mono text-xs tabular-nums text-forest transition-colors hover:border-gold">
      <button
        type="button"
        onClick={handleInspect}
        title={`Inspect on-chain lifecycle (${hash})`}
        className="inline-flex items-center gap-1 px-2 py-1 text-left hover:text-ink"
      >
        <span>{shortHash(hash)}</span>
        <ArrowUpRight size={12} className="shrink-0 text-gold-deep" />
      </button>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy full transaction hash"
        aria-label="Copy transaction hash"
        className="border-l border-line px-1.5 py-1 text-muted hover:text-ink"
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
        'inline-flex max-w-full items-center gap-1.5 font-mono text-xs tabular-nums transition-colors hover:text-gold-deep',
        className,
      )}
    >
      <span className={full ? 'break-all text-left' : 'truncate'}>{full ? value : shortHash(value)}</span>
      {copied ? <Check size={11} className="shrink-0 text-ok" /> : <Copy size={11} className="shrink-0 opacity-70" />}
    </button>
  )
}

export const PageHeader = ({
  title,
  sub,
  right,
}: {
  title: string
  sub?: string
  right?: ReactNode
}) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="font-display text-3xl text-ink">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
    {right}
  </div>
)

export function Field({
  label,
  className,
  ...p
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={clsx('block text-sm', className)}>
      {label}
      <input {...p} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm" />
    </label>
  )
}

const TONE: Record<string, string> = {
  CONFIRMED: 'ok',
  COMPLETED: 'ok',
  ONLINE: 'ok',
  VERIFIED: 'ok',
  APPROVED: 'ok',
  CLEARED: 'ok',
  EXECUTED: 'ok',
  MINTED: 'ok',
  FINALIZED: 'ok',
  UNVERIFIED: 'warn',
  OFFLINE: 'warn',
  PENDING: 'warn',
  REVERTED: 'bad',
  REJECTED: 'bad',
  FAILED: 'bad',
  FROZEN: 'bad',
}

export function Tag({ v }: { v?: string }) {
  const t = Object.entries(TONE).find(([k]) => (v ?? '').toUpperCase().includes(k))?.[1] ?? 'info'
  const c = {
    ok: 'bg-ok/10 text-ok border-ok/20',
    warn: 'bg-warn/10 text-warn border-warn/20',
    bad: 'bg-bad/10 text-bad border-bad/20',
    info: 'bg-info/10 text-info border-info/20',
  }[t]
  return (
    <span className={clsx('inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium', c)}>
      {(v ?? '—').replaceAll('_', ' ')}
    </span>
  )
}

export function DataTable({
  cols,
  data,
  empty = 'Nothing here yet.',
  error,
}: {
  cols: [string, (r: any) => ReactNode][]
  data: any[]
  empty?: string
  error?: unknown
}) {
  if (error) return <p role="alert" className="rounded-lg bg-bad/10 p-4 text-sm text-bad">{(error as Error).message}</p>
  return (
    <div className="overflow-x-auto rounded-[14px] border border-line bg-paper">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
          <tr>
            {cols.map(([h]) => (
              <th key={h} className="p-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.length === 0 ? (
            <tr>
              <td colSpan={cols.length} className="p-6 text-muted">
                {empty}
              </td>
            </tr>
          ) : (
            data.map((r, i) => (
              <tr key={r.id ?? r.tx_hash ?? i}>
                {cols.map(([h, f]) => (
                  <td key={h} className="num p-3">
                    {f(r)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export const Result = ({ m }: { m: { isError: boolean; isSuccess: boolean; error: unknown; data?: any } }) =>
  m.isError ? (
    <p role="alert" className="rounded-lg bg-bad/10 p-3 text-sm text-bad">
      {(m.error as Error).message}
    </p>
  ) : m.isSuccess ? (
    <p className="flex flex-wrap items-center gap-2 rounded-lg bg-ok/10 p-3 text-sm text-ok">
      <span>Done.</span>
      {(m.data?.tx_hash ?? m.data?.burn_tx_hash ?? m.data?.execution_tx_hash ?? m.data?.freeze_tx_hash) && (
        <TxHashBadge
          hash={m.data.tx_hash ?? m.data.burn_tx_hash ?? m.data.execution_tx_hash ?? m.data.freeze_tx_hash}
        />
      )}
    </p>
  ) : null

export function Select({
  label,
  children,
  ...p
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="block text-sm">
      {label}
      <select {...p} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm">
        {children}
      </select>
    </label>
  )
}

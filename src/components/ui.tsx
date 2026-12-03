import clsx from 'clsx'
import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { Copy } from 'lucide-react'
import { shortHash } from '../lib/formatters'

export const Card = ({ className, children }: { className?: string; children: ReactNode }) =>
  <div className={clsx('rounded-[14px] border border-line bg-paper p-5 shadow-[0_1px_0_rgba(11,31,26,.04)]', className)}>{children}</div>

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) {
  return <button {...p} className={clsx('inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50',
    variant === 'primary' ? 'bg-gold text-ink hover:bg-gold-deep hover:text-white' : 'border border-line text-body hover:bg-ivory', className)} />
}

export const KpiTile = ({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: string; accent?: boolean }) => (
  <Card className={accent ? 'bg-forest text-white border-forest' : ''}>
    <p className={clsx('text-xs uppercase tracking-wider', accent ? 'text-gold-soft' : 'text-muted')}>{label}</p>
    <p className="num mt-2 font-display text-3xl">{value}</p>
    {hint && <p className={clsx('mt-1 text-xs', accent ? 'text-white/60' : 'text-muted')}>{hint}</p>}
  </Card>
)

export const TxHashBadge = ({ hash }: { hash: string }) => (
  <button onClick={() => navigator.clipboard?.writeText(hash)} title="Copy transaction hash"
    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory px-2.5 py-1 font-mono text-xs text-forest hover:border-gold">
    {shortHash(hash)} <Copy size={12} />
  </button>
)

export const PageHeader = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="mb-6"><h1 className="font-display text-3xl text-ink">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>)

export function Field({ label, className, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={clsx('block text-sm', className)}>{label}<input {...p} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm" /></label>
}

const TONE: Record<string, string> = { VERIFIED: 'ok', APPROVED: 'ok', CLEARED: 'ok', EXECUTED: 'ok', MINTED: 'ok', PENDING: 'warn', REJECTED: 'bad', FAILED: 'bad', FROZEN: 'bad' }
export function Tag({ v }: { v?: string }) {
  const t = Object.entries(TONE).find(([k]) => (v ?? '').toUpperCase().includes(k))?.[1] ?? 'info'
  const c = { ok: 'bg-ok/10 text-ok', warn: 'bg-warn/10 text-warn', bad: 'bg-bad/10 text-bad', info: 'bg-info/10 text-info' }[t]
  return <span className={clsx('rounded-full px-2.5 py-1 text-xs font-medium', c)}>{(v ?? '—').replaceAll('_', ' ')}</span>
}

export function DataTable({ cols, data, empty = 'Nothing here yet.', error }: { cols: [string, (r: any) => ReactNode][]; data: any[]; empty?: string; error?: unknown }) {
  if (error) return <p role="alert" className="rounded-lg bg-bad/10 p-4 text-sm text-bad">{(error as Error).message}</p>
  return (
    <div className="overflow-x-auto rounded-[14px] border border-line bg-paper">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wider text-muted"><tr>{cols.map(([h]) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{data.length === 0 ? <tr><td colSpan={cols.length} className="p-6 text-muted">{empty}</td></tr> :
          data.map((r, i) => <tr key={r.id ?? i}>{cols.map(([h, f]) => <td key={h} className="num p-3">{f(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>)
}
export const Result = ({ m }: { m: { isError: boolean; isSuccess: boolean; error: unknown; data?: any } }) =>
  m.isError ? <p role="alert" className="rounded-lg bg-bad/10 p-3 text-sm text-bad">{(m.error as Error).message}</p> :
  m.isSuccess ? <p className="rounded-lg bg-ok/10 p-3 text-sm text-ok">Done.{(m.data?.tx_hash ?? m.data?.burn_tx_hash ?? m.data?.execution_tx_hash ?? m.data?.freeze_tx_hash) && <> <TxHashBadge hash={m.data.tx_hash ?? m.data.burn_tx_hash ?? m.data.execution_tx_hash ?? m.data.freeze_tx_hash} /></>}</p> : null

export function Select({ label, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="block text-sm">{label}<select {...p} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm">{children}</select></label>
}

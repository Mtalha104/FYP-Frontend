import { useMemo, useState } from 'react'
import { Activity, Coins, Scale, Search, ShieldCheck, Vault, X } from 'lucide-react'
import clsx from 'clsx'
import { useGet } from '../../queries'
import { Card, Chip, PageHeader, TxHashBadge } from '../../components/ui'
import { actionLabel, when } from '../../lib/formatters'

export function Audit() {
  const q = useGet<any[]>('/api/logs?limit=200')
  const [mod, setMod] = useState('ALL')
  const [search, setSearch] = useState('')

  const logs = q.data ?? []

  const modules = useMemo(() => {
    const s = new Set<string>(['ALL'])
    logs.forEach((l) => {
      if (l.module) s.add(String(l.module).toUpperCase())
    })
    return Array.from(s)
  }, [logs])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return logs.filter((r) => {
      if (mod !== 'ALL' && String(r.module ?? '').toUpperCase() !== mod) return false
      if (!query) return true
      return [r.actor_email, r.module, r.action, r.entity_type, r.entity_id, r.tx_hash]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [logs, mod, search])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="Audit log"
        sub="Every action taken on the platform, who did it, and its blockchain receipt where there is one."
        right={<Chip>{filtered.length} Events</Chip>}
      />

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line bg-paper p-4 shadow-[var(--gp-shadow-hover)]">
        <div className="relative min-w-[240px] max-w-md flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor email, action, entity, or 0x hash…"
            aria-label="Filter audit logs"
            className="h-[38px] w-full rounded-lg border border-line bg-raised pl-9 pr-8 text-xs text-ink placeholder:text-muted focus:bg-paper"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {modules.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMod(m)}
              className={clsx(
                'cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-colors',
                mod === m
                  ? 'border-forest bg-forest text-white'
                  : 'border-line bg-raised text-muted hover:text-ink',
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical Chronological Timeline Stream */}
      <Card>
        {q.isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-inset/70" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            Nothing matches your search.
          </p>
        ) : (
          <ol className="relative ml-3 border-l-2 border-line-subtle pl-6 space-y-4">
            {filtered.map((r: any) => {
              const m = String(r.module ?? '').toLowerCase()
              const ModIcon = m.includes('custody')
                ? Vault
                : m.includes('token')
                  ? Coins
                  : m.includes('succession')
                    ? Scale
                    : m.includes('iam')
                      ? ShieldCheck
                      : Activity

              return (
                <li key={r.id} className="relative">
                  <span className="absolute -left-[37px] top-2 grid h-7 w-7 place-items-center rounded-full border border-line bg-paper text-forest shadow-xs">
                    <ModIcon size={13} />
                  </span>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-subtle bg-raised/55 p-3.5 transition-colors hover:border-[var(--gp-border-strong)] hover:bg-paper">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[var(--gp-brand-tint)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-forest">
                          {r.module}
                        </span>
                        <b className="text-[13.5px] font-bold text-ink">{actionLabel(r.action)}</b>
                        {r.entity_type && (
                          <span className="font-mono text-xs text-muted">
                            · {r.entity_type} #{r.entity_id ?? ''}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Actor: <b className="font-medium text-body">{r.actor_email ?? 'system'}</b> ·{' '}
                        <span className="font-mono">{when(r.created_at)}</span>
                      </p>
                    </div>

                    <div>
                      {r.tx_hash ? (
                        <TxHashBadge hash={r.tx_hash} />
                      ) : (
                        <span className="rounded-full bg-inset px-2.5 py-0.5 text-[10.5px] font-semibold text-muted">
                          Not on blockchain
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </Card>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { Activity, RefreshCw, Search, X } from 'lucide-react'
import { BLOCKCHAIN_SUMMARY, BLOCKCHAIN_TXS, useGet } from '../../queries'
import { Button, Card, CopyableHex, PageHeader, Tag } from '../../components/ui'
import {
  actionLabel,
  blockFmt,
  grams,
  intFmt,
  n,
  pkr,
  rpcDisplay,
  shortHash,
  when,
} from '../../lib/formatters'
import { consumePendingTxHash, INSPECT_TX_EVENT } from '../../lib/navigation'
import {
  normalizeTransactions,
  type BlockchainSummary,
  type BlockchainTransaction,
} from '../../types/blockchain'
import { CumulativeLedgerChart } from './cumulative-chart'
import { LifecycleInspector } from './lifecycle-inspector'

export { CumulativeLedgerChart } from './cumulative-chart'
export { LifecycleInspector } from './lifecycle-inspector'

export function filterTransactions(
  txs: BlockchainTransaction[],
  moduleFilter: string,
  searchQuery: string,
): BlockchainTransaction[] {
  const mod = moduleFilter.trim().toUpperCase()
  const q = searchQuery.trim().toLowerCase()
  return txs.filter((tx) => {
    if (mod && mod !== 'ALL' && (tx.module ?? '').toUpperCase() !== mod) {
      return false
    }
    if (!q) return true
    const haystack = [
      tx.tx_hash,
      tx.actor_email,
      tx.module,
      tx.action,
      tx.entity_type,
      tx.entity_id != null ? String(tx.entity_id) : '',
      tx.onchain?.contract_name,
      tx.onchain?.block_number != null ? String(tx.onchain.block_number) : '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

function readUrlTx(): string {
  if (typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('tx')?.trim() ?? ''
}

function readUrlModule(): string {
  if (typeof window === 'undefined') return 'ALL'
  return new URLSearchParams(window.location.search).get('module')?.trim().toUpperCase() || 'ALL'
}

export function BlockchainExplorer() {
  const [selectedTxHash, setSelectedTxHash] = useState<string>(() => {
    const pending = consumePendingTxHash()
    return readUrlTx() || pending
  })
  const didInitSelect = useRef<boolean>(Boolean(selectedTxHash))
  const [moduleFilter, setModuleFilter] = useState<string>(() => readUrlModule())
  const [search, setSearch] = useState<string>('')

  const summaryQ = useGet<BlockchainSummary>(BLOCKCHAIN_SUMMARY)
  const txsQ = useGet<BlockchainTransaction[]>(`${BLOCKCHAIN_TXS}?limit=200`)

  const allTxs = useMemo(() => normalizeTransactions(txsQ.data), [txsQ.data])

  // Sync URL query / global TxHashBadge inspect events
  useEffect(() => {
    const onInspect = (e: Event) => {
      const hash = (e as CustomEvent<string>).detail
      if (hash) {
        didInitSelect.current = true
        setSelectedTxHash(hash)
      }
    }
    const onPop = () => {
      const txFromUrl = readUrlTx()
      if (txFromUrl) {
        didInitSelect.current = true
        setSelectedTxHash(txFromUrl)
      }
    }
    window.addEventListener(INSPECT_TX_EVENT, onInspect)
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener(INSPECT_TX_EVENT, onInspect)
      window.removeEventListener('popstate', onPop)
    }
  }, [])

  // Auto-select newest transaction once on initial load when no URL ?tx= was requested
  useEffect(() => {
    if (!didInitSelect.current && !selectedTxHash && allTxs.length > 0) {
      didInitSelect.current = true
      setSelectedTxHash(allTxs[0].tx_hash)
    }
  }, [allTxs, selectedTxHash])

  const selectTx = (hash: string) => {
    didInitSelect.current = true
    setSelectedTxHash(hash)
    if (typeof window !== 'undefined' && window.location.pathname.includes('blockchain')) {
      const params = new URLSearchParams(window.location.search)
      params.set('tx', hash)
      window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`)
    }
  }

  const clearSelection = () => {
    didInitSelect.current = true
    setSelectedTxHash('')
    if (typeof window !== 'undefined' && window.location.pathname.includes('blockchain')) {
      const params = new URLSearchParams(window.location.search)
      params.delete('tx')
      const qs = params.toString()
      window.history.replaceState({}, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname)
    }
  }

  const detailQ = useGet<BlockchainTransaction>(
    `/api/blockchain/transactions/${encodeURIComponent(selectedTxHash)}`,
    Boolean(selectedTxHash),
  )

  const filteredTxs = useMemo(
    () => filterTransactions(allTxs, moduleFilter, search),
    [allTxs, moduleFilter, search],
  )

  const summary = summaryQ.data
  const selectedFromList =
    allTxs.find((t) => t.tx_hash?.toLowerCase() === selectedTxHash?.toLowerCase()) ?? null
  const activeTx = detailQ.data ?? selectedFromList

  const modules = useMemo(() => {
    const set = new Set<string>(['ALL'])
    ;(summary?.module_breakdown ?? []).forEach((m) => {
      if (m.module) set.add(m.module.toUpperCase())
    })
    allTxs.forEach((t) => {
      if (t.module) set.add(t.module.toUpperCase())
    })
    return Array.from(set)
  }, [summary?.module_breakdown, allTxs])

  const totalBreakdownCount = Math.max(
    1,
    (summary?.module_breakdown ?? []).reduce((acc, item) => acc + n(item.count), 0),
  )

  const onchainSharePct =
    summary && n(summary.total_cumulative_transactions) > 0
      ? Math.min(100, (n(summary.onchain_confirmed_count) / n(summary.total_cumulative_transactions)) * 100)
      : 0

  const isRefreshing = summaryQ.isFetching || txsQ.isFetching
  const handleRefresh = () => {
    void summaryQ.refetch()
    void txsQ.refetch()
    if (selectedTxHash) void detailQ.refetch()
  }

  const contracts = [
    ['KYC Compliance Registry', summary?.contracts?.kyc_registry],
    ['Gold Vault Registry', summary?.contracts?.vault_registry],
    ['Institutional Gold Token (IGLD)', summary?.contracts?.igld_token],
    ['Shariah Succession Executor', summary?.contracts?.succession_executor],
  ] as const

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Blockchain Explorer & Lifecycle"
        sub="Permissioned EVM ledger telemetry, cumulative bullion volume, and 5-stage transaction receipt verification."
        right={
          <Button variant="ghost" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw size={14} className={clsx(isRefreshing && 'animate-spin')} />
            Refresh Ledger
          </Button>
        }
      />

      {(summaryQ.error || txsQ.error) && (
        <p role="alert" className="rounded-lg border border-bad/30 bg-bad/10 p-4 text-sm text-bad">
          {((summaryQ.error ?? txsQ.error) as Error).message}
        </p>
      )}

      {/* 1. Live Chain Telemetry Header */}
      <section
        aria-label="Live chain telemetry"
        className="overflow-hidden rounded-[14px] border border-forest bg-ink text-white shadow-[0_1px_0_rgba(11,31,26,.08)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={clsx(
                'inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-xs font-medium',
                summary?.chain_connected
                  ? 'border-ok/40 bg-ok/20 text-[#8CE0B8]'
                  : 'border-warn/40 bg-warn/20 text-gold-soft',
              )}
            >
              <span
                className={clsx(
                  'h-2 w-2 rounded-full',
                  summary?.chain_connected ? 'bg-[#8CE0B8]' : 'bg-gold',
                )}
              />
              {summaryQ.isLoading
                ? 'SYNCING RPC…'
                : summary?.chain_connected
                  ? 'RPC CONNECTED'
                  : 'NODE OFFLINE'}
            </span>
            <span className="num font-mono text-xs text-white/85">
              {rpcDisplay(summary?.rpc_url)} · Chain {summary?.chain_id ?? 31337}
            </span>
          </div>

          <div className="num flex flex-wrap items-center gap-5 font-mono text-xs">
            <div>
              <span className="text-white/55">Latest Block </span>
              <span className="rounded bg-forest px-2 py-0.5 font-semibold text-gold-soft">
                {summary ? blockFmt(summary.latest_block) : '…'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/55">Relayer Signer</span>
              <CopyableHex value={summary?.relayer_address} className="text-white hover:text-gold-soft" />
            </div>
          </div>
        </div>

        {/* 4 Deployed Smart Contract Addresses */}
        <div className="grid gap-px bg-white/10 sm:grid-cols-2 xl:grid-cols-4">
          {contracts.map(([label, addr]) => (
            <div key={label} className="min-w-0 bg-ink px-5 py-3">
              <p className="text-[11px] uppercase tracking-wider text-gold-soft/80">{label}</p>
              <div className="mt-1">
                <CopyableHex value={addr} className="text-white/90 hover:text-gold-soft" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Core Metrics Ledger (3 Institutional Pillars) */}
      <section aria-label="Core blockchain metrics" className="grid gap-4 lg:grid-cols-3">
        {/* Metric 1: Total Blockchain Transactions */}
        <Card className="min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Total Blockchain Transactions
              </p>
              <Activity size={15} className="text-forest" />
            </div>
            <p className="num mt-2 font-display text-4xl text-ink">
              {summaryQ.isLoading ? '…' : intFmt(summary?.total_blockchain_transactions)}
            </p>
            <p className="mt-1 text-xs text-muted">Deduplicated on-chain state transitions</p>
          </div>
          <dl className="num mt-4 space-y-1.5 border-t border-line pt-3 font-mono text-xs">
            <div className="flex justify-between">
              <dt className="text-muted">Confirmed EVM Receipts</dt>
              <dd className="font-medium text-ok">{intFmt(summary?.onchain_confirmed_count)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Current Block Height</dt>
              <dd className="font-medium text-ink">{blockFmt(summary?.latest_block)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Network Consensus</dt>
              <dd className="text-body">Chain {summary?.chain_id ?? 31337}</dd>
            </div>
          </dl>
        </Card>

        {/* Metric 2: Total Cumulative Transactions */}
        <Card className="min-w-0 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Total Cumulative Transactions
            </p>
            <p className="num mt-2 font-display text-4xl text-ink">
              {summaryQ.isLoading ? '…' : intFmt(summary?.total_cumulative_transactions)}
            </p>
            <p className="mt-1 text-xs text-muted">All-time audit &amp; on-chain lifecycle events</p>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 flex h-2 overflow-hidden rounded-full bg-ivory">
              <div
                className="bg-forest transition-all"
                style={{ width: `${onchainSharePct.toFixed(1)}%` }}
                title={`On-chain confirmed: ${onchainSharePct.toFixed(1)}%`}
              />
              <div
                className="bg-gold"
                style={{ width: `${Math.max(0, 100 - onchainSharePct).toFixed(1)}%` }}
                title="Off-chain workflow events"
              />
            </div>
            <dl className="num space-y-1.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <dt className="inline-flex items-center gap-1.5 text-muted">
                  <span className="h-2 w-2 rounded-sm bg-forest" /> On-Chain Confirmed
                </dt>
                <dd className="font-medium text-ink">{intFmt(summary?.onchain_confirmed_count)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="inline-flex items-center gap-1.5 text-muted">
                  <span className="h-2 w-2 rounded-sm bg-gold" /> Off-Chain Lifecycle Events
                </dt>
                <dd className="font-medium text-ink">{intFmt(summary?.offchain_lifecycle_events)}</dd>
              </div>
            </dl>
          </div>
        </Card>

        {/* Metric 3: Transaction Volume */}
        <Card tone="forest" className="min-w-0 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gold-soft">
              Transaction Volume (IGLD)
            </p>
            <p className="num mt-2 font-display text-4xl text-white">
              {summaryQ.isLoading ? '…' : grams(summary?.volume?.total_igld_volume_grams)}
            </p>
            <p className="mt-1 text-xs text-white/65">Cumulative minted, transferred &amp; redeemed gold</p>
          </div>

          <dl className="num mt-4 space-y-1.5 border-t border-white/15 pt-3 font-mono text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-white/65">Minted · Transferred · Burned</dt>
              <dd className="text-right text-gold-soft">
                {grams(summary?.volume?.minted_igld_grams)} · {grams(summary?.volume?.transferred_igld_grams)} ·{' '}
                {grams(summary?.volume?.burned_igld_grams)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/65">Verified Vault Gold</dt>
              <dd className="font-medium text-white">{grams(summary?.volume?.verified_vault_gold_grams)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/65">Settled PKR Volume</dt>
              <dd className="font-medium text-gold-soft">{pkr(summary?.volume?.settled_pkr_volume)}</dd>
            </div>
          </dl>
        </Card>
      </section>

      {/* 3. Cumulative Visualization + Module Breakdown */}
      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <CumulativeLedgerChart
            series={summary?.cumulative_series ?? []}
            onSelectTx={(hash) => selectTx(hash)}
          />
        </div>

        <Card className="min-w-0 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Domain Distribution</p>
            <h2 className="mt-0.5 font-display text-xl text-ink">Transactions by Module</h2>
            <p className="mt-1 text-xs text-muted">Click a module to filter the ledger below.</p>

            <div className="mt-4 space-y-3">
              {(summary?.module_breakdown ?? []).length === 0 ? (
                <p className="text-sm text-muted">No module breakdown recorded yet.</p>
              ) : (
                (summary?.module_breakdown ?? []).map((item) => {
                  const pct = (n(item.count) / totalBreakdownCount) * 100
                  const active = moduleFilter === item.module.toUpperCase()
                  return (
                    <button
                      key={item.module}
                      type="button"
                      onClick={() => setModuleFilter(active ? 'ALL' : item.module.toUpperCase())}
                      className={clsx(
                        'block w-full rounded-lg border p-2.5 text-left transition-colors',
                        active ? 'border-gold bg-ivory' : 'border-line bg-paper hover:bg-ivory/60',
                      )}
                    >
                      <div className="num flex items-center justify-between text-xs">
                        <span className="font-mono font-medium text-ink">{item.module}</span>
                        <span className="font-mono text-muted">
                          <b className="text-ink">{intFmt(item.count)}</b> ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ivory">
                        <div
                          className={clsx('h-full rounded-full', active ? 'bg-gold' : 'bg-forest')}
                          style={{ width: `${Math.max(4, pct).toFixed(1)}%` }}
                        />
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {moduleFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setModuleFilter('ALL')}
              className="mt-4 w-full rounded-lg border border-line py-2 text-xs font-medium text-muted hover:bg-ivory hover:text-ink"
            >
              Reset filter ({moduleFilter})
            </button>
          )}
        </Card>
      </section>

      {/* 4. Ledger Table + 5-Stage Lifecycle Split-Panel */}
      <section aria-label="Blockchain transaction ledger" className="min-w-0 space-y-4">
        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line bg-paper p-4">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by 0x… tx hash, actor email, action, or block #"
              aria-label="Search blockchain transactions"
              className="w-full rounded-lg border border-line bg-ivory/50 py-2 pl-9 pr-8 font-mono text-xs text-ink placeholder:font-sans placeholder:text-muted focus:bg-white"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by module">
            {modules.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModuleFilter(m)}
                className={clsx(
                  'rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors',
                  moduleFilter === m
                    ? 'border-ink bg-ink text-gold-soft'
                    : 'border-line bg-ivory/60 text-muted hover:border-gold hover:text-ink',
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Master-Detail Grid */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)]">
          {/* Ledger Table */}
          <div className="min-w-0 overflow-x-auto rounded-[14px] border border-line bg-paper">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-ivory/50 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Tx &amp; Time</th>
                  <th className="px-2.5 py-2.5 font-medium">Block</th>
                  <th className="px-2.5 py-2.5 font-medium">Module &amp; Action</th>
                  <th className="px-2.5 py-2.5 text-right font-medium">Volume</th>
                  <th className="px-3 py-2.5 font-medium">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {txsQ.isLoading ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-sm text-muted">
                      Loading blockchain ledger…
                    </td>
                  </tr>
                ) : filteredTxs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-sm text-muted">
                      No blockchain transactions match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTxs.map((r) => {
                    const isSelected = r.tx_hash?.toLowerCase() === selectedTxHash?.toLowerCase()
                    const hasG = r.amount_grams !== null && r.amount_grams !== undefined && n(r.amount_grams) > 0
                    const hasP = r.amount_pkr !== null && r.amount_pkr !== undefined && n(r.amount_pkr) > 0
                    return (
                      <tr
                        key={r.tx_hash}
                        onClick={() => selectTx(r.tx_hash)}
                        className={clsx(
                          'cursor-pointer transition-colors',
                          isSelected ? 'bg-gold-soft/35' : 'hover:bg-ivory/70',
                        )}
                      >
                        <td className="num whitespace-nowrap px-3 py-2.5 font-mono text-xs text-forest">
                          <span
                            className={clsx(
                              'inline-flex items-center gap-1.5 font-medium',
                              isSelected && 'text-ink underline decoration-gold underline-offset-4',
                            )}
                          >
                            {shortHash(r.tx_hash)}
                          </span>
                          <div className="mt-0.5 text-[11px] text-muted">{when(r.created_at)}</div>
                        </td>
                        <td className="num whitespace-nowrap px-2.5 py-2.5 font-mono text-xs text-ink">
                          {blockFmt(r.onchain?.block_number)}
                        </td>
                        <td className="max-w-[210px] px-2.5 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-line bg-ivory px-1.5 py-0.5 font-mono text-[10px] font-medium text-forest">
                              {r.module}
                            </span>
                            <span className="text-xs font-medium text-ink">{actionLabel(r.action)}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {r.actor_email ?? 'system'}
                            {r.onchain?.contract_name ? ` · ${r.onchain.contract_name}` : ''}
                          </p>
                        </td>
                        <td className="num whitespace-nowrap px-2.5 py-2.5 text-right font-mono text-xs">
                          {hasG ? (
                            <span className="font-medium text-ink">{grams(r.amount_grams)}</span>
                          ) : hasP ? (
                            <span className="font-medium text-ink">{pkr(r.amount_pkr)}</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                          {hasG && hasP && (
                            <div className="text-[11px] text-muted">{pkr(r.amount_pkr)}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <Tag v={r.onchain?.status ?? 'UNVERIFIED'} />
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Sticky 5-Stage Lifecycle Inspector */}
          <div className="min-w-0 xl:sticky xl:top-6">
            <LifecycleInspector
              tx={activeTx}
              queriedHash={selectedTxHash}
              detailError={detailQ.error}
              isLoadingDetail={detailQ.isLoading || detailQ.isFetching}
              onClose={selectedTxHash ? clearSelection : undefined}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

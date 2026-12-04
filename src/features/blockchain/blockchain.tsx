import { useEffect, useMemo, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import {
  AlertTriangle,
  ArrowLeft,
  Blocks,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  IdCard,
  Search,
  Send,
  ShoppingCart,
  Vault,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { BLOCKCHAIN_SUMMARY, BLOCKCHAIN_TXS } from '../../queries'
import { api } from '../../lib/api'
import { useAuth } from '../../store/auth-store'
import { Card, CopyableHex, EmptyState, ProgressBar, StepList, type StepItem } from '../../components/ui'
import { actionLabel, blockFmt, explorerTxUrl, grams, intFmt, n, pkr, shortHash, when } from '../../lib/formatters'
import { consumePendingTxHash, INSPECT_TX_EVENT } from '../../lib/navigation'
import { normalizeTransactions, type BlockchainSummary, type BlockchainTransaction } from '../../types/blockchain'
import { LifecycleInspector } from './lifecycle-inspector'

export { CumulativeLedgerChart } from './cumulative-chart'
export { LifecycleInspector } from './lifecycle-inspector'

/* ------------------------------------------------------------------ */
/* Pure helpers (exported for tests)                                   */
/* ------------------------------------------------------------------ */

export function filterTransactions(
  txs: BlockchainTransaction[],
  moduleFilter: string,
  searchQuery: string,
): BlockchainTransaction[] {
  const mod = moduleFilter.trim().toUpperCase()
  const q = searchQuery.trim().toLowerCase()
  return txs.filter((tx) => {
    if (mod && mod !== 'ALL' && (tx.module ?? '').toUpperCase() !== mod) return false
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

export type GoldBar = {
  id: number
  serial_number: string
  vault_id?: number
  refiner_id?: number
  purity_id?: number
  gross_weight_grams: string
  fine_weight_grams: string
  assay_doc_hash?: string | null
  is_encumbered?: boolean
  status: string
  onchain_bar_id?: string | null
  tx_hash?: string | null
  created_at: string
  verified_at?: string | null
}

export type MintRecord = {
  id: number
  gold_bar_id: number
  recipient_wallet: string
  minted_grams: string
  tx_hash: string
  created_at: string
}

export type SearchResult =
  | { kind: 'empty' }
  | { kind: 'bar'; bar: GoldBar }
  | { kind: 'bars'; bars: GoldBar[] }
  | { kind: 'tx'; hash: string }
  | { kind: 'block'; block: number; txs: BlockchainTransaction[] }
  | { kind: 'wallet'; address: string; txs: BlockchainTransaction[]; mints: MintRecord[] }
  | { kind: 'none'; query: string }

/** Work out what the user typed: a bar serial, tx hash, block number or wallet. */
export function resolveSearch(
  raw: string,
  bars: GoldBar[],
  txs: BlockchainTransaction[],
  mints: MintRecord[],
): SearchResult {
  const q = raw.trim()
  if (!q) return { kind: 'empty' }
  const lower = q.toLowerCase()

  if (/^#?\d+$/.test(q)) {
    const block = Number(q.replace('#', ''))
    return { kind: 'block', block, txs: txs.filter((t) => t.onchain?.block_number === block) }
  }

  if (/^0x[0-9a-f]{40}$/i.test(q)) {
    const same = (a?: string | null) => (a ?? '').toLowerCase() === lower
    return {
      kind: 'wallet',
      address: q,
      txs: txs.filter((t) => same(t.onchain?.from_address) || same(t.onchain?.to_address)),
      mints: mints.filter((m) => same(m.recipient_wallet)),
    }
  }

  if (lower.startsWith('0x')) {
    const barById = bars.find((b) => (b.onchain_bar_id ?? '').toLowerCase().startsWith(lower))
    if (barById && lower.length >= 6) return { kind: 'bar', bar: barById }
    if (/^0x[0-9a-f]{64}$/i.test(q)) return { kind: 'tx', hash: q }
    const tx = txs.find((t) => t.tx_hash.toLowerCase().startsWith(lower))
    if (tx && lower.length >= 6) return { kind: 'tx', hash: tx.tx_hash }
    return { kind: 'none', query: q }
  }

  const matches = bars.filter((b) => b.serial_number.toLowerCase().includes(lower))
  const exact = matches.find((b) => b.serial_number.toLowerCase() === lower)
  if (exact) return { kind: 'bar', bar: exact }
  if (matches.length === 1) return { kind: 'bar', bar: matches[0] }
  if (matches.length > 1) return { kind: 'bars', bars: matches }
  return { kind: 'none', query: q }
}

export function barOnChain(bar: GoldBar) {
  return Boolean(bar.onchain_bar_id && bar.tx_hash) && bar.status !== 'REJECTED'
}

export function mintedOnBar(bar: GoldBar, mints: MintRecord[]) {
  return mints.filter((m) => m.gold_bar_id === bar.id).reduce((s, m) => s + n(m.minted_grams), 0)
}

const PLAIN_ACTION: Record<string, string> = {
  GOLD_BAR_VERIFIED: 'Gold bar recorded',
  GOLD_BAR_REJECTED: 'Gold bar rejected',
  IGLD_MINTED: 'IGLD minted',
  KYC_APPROVED: 'Investor approved',
  KYC_REJECTED: 'Investor rejected',
  REDEMPTION_BURNED: 'Cash-out (tokens burned)',
  PORTFOLIO_BUY_IGLD: 'Gold purchase',
  PORTFOLIO_P2P_TRANSFER: 'Gold transfer',
  SUCCESSION_FROZEN: 'Estate wallet frozen',
  SUCCESSION_EXECUTED: 'Estate distributed',
}
export const plainAction = (a?: string | null) => (a && PLAIN_ACTION[a]) || actionLabel(a)

const actionIcon = (a?: string | null) => {
  const s = String(a ?? '')
  if (s.includes('BAR')) return Vault
  if (s.includes('MINT')) return Coins
  if (s.includes('KYC')) return IdCard
  if (s.includes('BURN') || s.includes('REDEEM')) return Flame
  if (s.includes('BUY')) return ShoppingCart
  if (s.includes('TRANSFER')) return Send
  return Blocks
}

/* ------------------------------------------------------------------ */
/* Data: signed-in users use the full API, visitors the public one     */
/* ------------------------------------------------------------------ */

const PUBLIC = '/api/public/explorer'
const PUBLIC_PATH: Record<string, string> = {
  [BLOCKCHAIN_SUMMARY]: `${PUBLIC}/summary`,
  '/api/custody/bars': `${PUBLIC}/bars`,
  '/api/lookups/master': `${PUBLIC}/lookups`,
}

export function explorerPath(path: string, isPublic: boolean) {
  if (!isPublic) return path
  if (PUBLIC_PATH[path]) return PUBLIC_PATH[path]
  if (path.startsWith(BLOCKCHAIN_TXS)) return path.replace(BLOCKCHAIN_TXS, `${PUBLIC}/transactions`)
  if (path.startsWith('/api/tokenization/mints')) return path.replace('/api/tokenization/mints', `${PUBLIC}/mints`)
  return path
}

function useExplorerGet<T = any>(path: string, enabled = true) {
  const isPublic = !useAuth((s) => s.token)
  const url = explorerPath(path, isPublic)
  return useQuery({ queryKey: [url], queryFn: () => api<T>(url, { auth: !isPublic }), enabled })
}

/* ------------------------------------------------------------------ */
/* URL helpers                                                         */
/* ------------------------------------------------------------------ */

const readParam = (k: string) =>
  typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get(k)?.trim() ?? ''

function writeParams(next: Record<string, string | null>) {
  if (typeof window === 'undefined' || !/blockchain|explorer/.test(window.location.pathname)) return
  const params = new URLSearchParams(window.location.search)
  Object.entries(next).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)))
  const qs = params.toString()
  window.history.replaceState({}, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname)
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function BlockchainExplorer() {
  const [query, setQuery] = useState(() => readParam('q'))
  const [input, setInput] = useState(() => readParam('q'))
  const [txHash, setTxHash] = useState(() => readParam('tx') || consumePendingTxHash())

  const summaryQ = useExplorerGet<BlockchainSummary>(BLOCKCHAIN_SUMMARY)
  const txsQ = useExplorerGet<BlockchainTransaction[]>(`${BLOCKCHAIN_TXS}?limit=200`)
  const barsQ = useExplorerGet<GoldBar[]>('/api/custody/bars')
  const mintsQ = useExplorerGet<MintRecord[]>('/api/tokenization/mints?limit=200')
  const lookups = useExplorerGet('/api/lookups/master').data

  const s = summaryQ.data
  const txs = useMemo(() => normalizeTransactions(txsQ.data), [txsQ.data])
  const bars = useMemo(() => (Array.isArray(barsQ.data) ? barsQ.data : []), [barsQ.data])
  const mints = useMemo(() => (Array.isArray(mintsQ.data) ? mintsQ.data : []), [mintsQ.data])

  useEffect(() => {
    const onInspect = (e: Event) => {
      const hash = (e as CustomEvent<string>).detail
      if (hash) openTx(hash)
    }
    window.addEventListener(INSPECT_TX_EVENT, onInspect)
    return () => window.removeEventListener(INSPECT_TX_EVENT, onInspect)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const runSearch = (q: string) => {
    const t = q.trim()
    setInput(t)
    setQuery(t)
    setTxHash('')
    writeParams({ q: t || null, tx: null })
  }

  function openTx(hash: string) {
    setTxHash(hash)
    setQuery('')
    writeParams({ tx: hash, q: null })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  const clearAll = () => {
    setTxHash('')
    setQuery('')
    setInput('')
    writeParams({ tx: null, q: null })
  }

  const result: SearchResult = txHash ? { kind: 'tx', hash: txHash } : resolveSearch(query, bars, txs, mints)
  const onChainBars = bars.filter(barOnChain)
  const totalMinted = n(s?.volume?.minted_igld_grams) || mints.reduce((a, m) => a + n(m.minted_grams), 0)

  return (
    <div className="space-y-6">
      {/* Search hero */}
      <div className="gp-hero-tile gp-hero-glow rounded-2xl px-6 py-8 sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-bold tracking-tight text-white sm:text-[30px]">Amanat Explorer</h1>
            <p className="mt-1 text-[14px] text-[var(--gp-brand-on-dark)]">
              Look up any gold bar, transaction, block or wallet on the Amanat blockchain.
            </p>
          </div>
          <span
            className={clsx(
              'inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold',
              s?.chain_connected ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300',
            )}
          >
            <span className={clsx('h-2 w-2 rounded-full', s?.chain_connected ? 'bg-emerald-400' : 'bg-amber-400')} />
            {s ? (s.chain_connected ? 'Network live' : 'Network offline') : 'Connecting…'}
          </span>
        </div>

        <form
          className="mt-6 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            runSearch(input)
          }}
        >
          <label className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search by bar serial, transaction hash, block number or wallet address"
              aria-label="Search the blockchain"
              className="h-14 w-full rounded-xl border border-transparent bg-white pl-12 pr-10 text-[15px] text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,0.5)] placeholder:text-[var(--gp-ink-faint)]"
            />
            {input && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={clearAll}
                className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-subtle hover:bg-inset"
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button
            type="submit"
            className="h-14 cursor-pointer rounded-xl px-6 text-[14.5px] font-semibold text-[#2E2104] hover:brightness-105"
            style={{ background: 'var(--gp-gradient-gold)' }}
          >
            Search
          </button>
        </form>
        {bars.length > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-white/50">
            Try:
            {[bars[0]?.serial_number, s ? `#${s.latest_block}` : null].filter(Boolean).map((ex) => (
              <button
                key={ex as string}
                type="button"
                onClick={() => runSearch(ex as string)}
                className="cursor-pointer rounded-full border border-white/15 px-2.5 py-0.5 font-mono text-[11.5px] text-white/75 hover:bg-white/10"
              >
                {ex}
              </button>
            ))}
          </p>
        )}
      </div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Latest block" value={s ? blockFmt(s.latest_block) : '—'} />
        <Stat label="Transactions" value={s ? intFmt(s.total_blockchain_transactions) : '—'} />
        <Stat label="Bars on blockchain" value={`${onChainBars.length} of ${bars.length}`} sub={grams(onChainBars.reduce((a, b) => a + n(b.fine_weight_grams), 0))} />
        <Stat label="IGLD minted" value={grams(totalMinted)} sub="1 IGLD = 1 g of vaulted gold" />
      </div>

      {/* Result or default lists */}
      {result.kind !== 'empty' ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-forest hover:text-brand-blue"
          >
            <ArrowLeft size={15} /> Back to explorer
          </button>
          {result.kind === 'bar' && (
            <BarResult bar={result.bar} mints={mints} txs={txs} lookups={lookups} onOpenTx={openTx} />
          )}
          {result.kind === 'bars' && (
            <Card title={`${result.bars.length} bars match “${query}”`} noPadding>
              <BarTable bars={result.bars} mints={mints} onOpen={(b) => runSearch(b.serial_number)} />
            </Card>
          )}
          {result.kind === 'tx' && <TxResult hash={result.hash} bars={bars} chainId={s?.chain_id} onOpenBar={(b) => runSearch(b.serial_number)} onClear={clearAll} />}
          {result.kind === 'block' && (
            <Card title={`Block #${result.block}`} subtitle={`${result.txs.length} transaction${result.txs.length === 1 ? '' : 's'}`} noPadding>
              {result.txs.length ? (
                <TxList txs={result.txs} onOpen={openTx} />
              ) : (
                <div className="p-5">
                  <EmptyState icon={<Blocks size={18} />} title="No Amanat transactions in this block" />
                </div>
              )}
            </Card>
          )}
          {result.kind === 'wallet' && <WalletResult address={result.address} txs={result.txs} mints={result.mints} onOpenTx={openTx} />}
          {result.kind === 'none' && (
            <Card>
              <EmptyState
                icon={<Search size={18} />}
                title={`Nothing found for “${result.query}”`}
                sub="Check the bar serial, or paste a full transaction hash (0x… 66 characters), a block number or a wallet address."
              />
            </Card>
          )}
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card title="Gold bars" subtitle="Is each bar recorded on the blockchain, and how much is minted?" noPadding>
            {barsQ.isLoading ? (
              <Skeleton />
            ) : bars.length === 0 ? (
              <div className="p-5">
                <EmptyState icon={<Vault size={18} />} title="No bars registered yet" />
              </div>
            ) : (
              <BarTable bars={bars} mints={mints} onOpen={(b) => runSearch(b.serial_number)} />
            )}
          </Card>
          <Card title="Latest transactions" noPadding>
            {txsQ.isLoading ? <Skeleton /> : <TxList txs={txs.slice(0, 10)} onOpen={openTx} />}
          </Card>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

const Stat = ({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) => (
  <div className="rounded-2xl border border-line bg-paper px-5 py-4 shadow-[var(--gp-shadow-card)]">
    <p className="text-[12px] text-subtle">{label}</p>
    <p className="num mt-1 font-display text-[22px] font-bold text-ink">{value}</p>
    {sub && <p className="mt-0.5 text-[11.5px] text-subtle">{sub}</p>}
  </div>
)

const Skeleton = () => (
  <div className="space-y-3 p-5">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="h-11 animate-pulse rounded-lg bg-inset" />
    ))}
  </div>
)

function OnChainBadge({ bar }: { bar: GoldBar }) {
  if (bar.status === 'REJECTED')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gp-danger-tint)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--gp-danger-ink)]">
        <XCircle size={12} /> Rejected
      </span>
    )
  return barOnChain(bar) ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gp-success-tint)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--gp-success-ink)]">
      <CheckCircle2 size={12} /> Yes
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gp-warning-tint)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--gp-warning-ink)]">
      <Clock size={12} /> Not yet
    </span>
  )
}

function MintedCell({ bar, mints }: { bar: GoldBar; mints: MintRecord[] }) {
  const fine = n(bar.fine_weight_grams)
  const minted = mintedOnBar(bar, mints)
  const pct = fine > 0 ? Math.min(100, (minted / fine) * 100) : 0
  const label = minted <= 0 ? 'Not minted' : pct >= 99.999 ? 'Fully minted' : `${pct.toFixed(0)}% minted`
  return (
    <div className="min-w-[120px]">
      <p className={clsx('text-[12.5px] font-semibold', minted <= 0 ? 'text-subtle' : pct >= 99.999 ? 'text-ok' : 'text-gold-deep')}>{label}</p>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-inset">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--gp-gradient-gold)' }} />
      </div>
    </div>
  )
}

function BarTable({ bars, mints, onOpen }: { bars: GoldBar[]; mints: MintRecord[]; onOpen: (b: GoldBar) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead className="whitespace-nowrap bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
          <tr>
            <th className="px-5 py-3">Bar serial</th>
            <th className="px-3 py-3 text-right">Fine gold</th>
            <th className="px-3 py-3">On blockchain</th>
            <th className="px-5 py-3">Minted</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line-subtle">
          {bars.map((b) => (
            <tr key={b.id} onClick={() => onOpen(b)} className="cursor-pointer hover:bg-raised/70">
              <td className="px-5 py-3.5">
                <span className="font-mono text-[12.5px] font-semibold text-brand-blue">{b.serial_number}</span>
              </td>
              <td className="num whitespace-nowrap px-3 py-3.5 text-right font-semibold text-ink">{grams(b.fine_weight_grams)}</td>
              <td className="px-3 py-3.5">
                <OnChainBadge bar={b} />
              </td>
              <td className="px-5 py-3.5">
                <MintedCell bar={b} mints={mints} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TxList({ txs, onOpen }: { txs: BlockchainTransaction[]; onOpen: (h: string) => void }) {
  if (!txs.length)
    return (
      <div className="p-5">
        <EmptyState icon={<Blocks size={18} />} title="No transactions yet" />
      </div>
    )
  return (
    <ul className="divide-y divide-line-subtle">
      {txs.map((t) => {
        const Icon = actionIcon(t.action)
        return (
          <li key={t.tx_hash}>
            <button type="button" onClick={() => onOpen(t.tx_hash)} className="flex w-full cursor-pointer items-center gap-3.5 px-5 py-3 text-left hover:bg-raised/70">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--gp-brand-tint)] text-forest">
                <Icon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-ink">{plainAction(t.action)}</p>
                <p className="truncate font-mono text-[11.5px] text-brand-blue">{shortHash(t.tx_hash)}</p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="num text-[13px] font-semibold text-ink">{t.amount_grams != null && n(t.amount_grams) > 0 ? grams(t.amount_grams) : ''}</p>
                <p className="text-[11.5px] text-subtle">
                  {blockFmt(t.onchain?.block_number)} · {when(t.created_at)}
                </p>
              </div>
              <ChevronRight size={15} className="shrink-0 text-subtle" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const Row = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
    <dt className="text-[13px] text-subtle">{k}</dt>
    <dd className="min-w-0 text-[13.5px] text-ink">{children}</dd>
  </div>
)

function BarResult({
  bar,
  mints,
  txs,
  lookups,
  onOpenTx,
}: {
  bar: GoldBar
  mints: MintRecord[]
  txs: BlockchainTransaction[]
  lookups: any
  onOpenTx: (h: string) => void
}) {
  const onChain = barOnChain(bar)
  const fine = n(bar.fine_weight_grams)
  const minted = mintedOnBar(bar, mints)
  const remaining = Math.max(0, fine - minted)
  const pct = fine > 0 ? Math.min(100, (minted / fine) * 100) : 0
  const barMints = mints.filter((m) => m.gold_bar_id === bar.id)
  const related = txs.filter((t) => t.entity_type === 'GOLD_BAR' && String(t.entity_id) === String(bar.id))
  const recordTx = related.find((t) => t.action === 'GOLD_BAR_VERIFIED')
  const vault = lookups?.vaults?.find((v: any) => v.id === bar.vault_id)
  const refiner = lookups?.refiners?.find((r: any) => r.id === bar.refiner_id)
  const purity = lookups?.purities?.find((p: any) => p.id === bar.purity_id)
  const rejected = bar.status === 'REJECTED'

  const steps: StepItem[] = [
    { title: 'Registered at the vault', subtitle: when(bar.created_at), state: 'done' },
    {
      title: rejected ? 'Rejected by compliance' : 'Verified and recorded on the blockchain',
      subtitle: onChain
        ? `${recordTx?.onchain?.block_number != null ? `Block #${recordTx.onchain.block_number} · ` : ''}${when(bar.verified_at)}`
        : rejected
          ? 'This bar will not be tokenized'
          : 'Waiting for a compliance checker to verify it',
      state: onChain ? 'done' : rejected ? 'pending' : 'active',
    },
    {
      title: minted <= 0 ? 'IGLD minted against this bar' : pct >= 99.999 ? 'Fully minted as IGLD' : 'Partly minted as IGLD',
      subtitle: minted > 0 ? `${grams(minted)} of ${grams(fine)}` : onChain ? 'Treasury has not minted any tokens yet' : 'Possible once the bar is on the blockchain',
      state: pct >= 99.999 ? 'done' : minted > 0 || onChain ? 'active' : 'pending',
    },
  ]

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl text-[#2E2104]" style={{ background: 'var(--gp-gradient-gold)' }}>
              <Vault size={24} />
            </span>
            <div>
              <p className="text-[12px] text-subtle">Gold bar</p>
              <h2 className="font-mono text-[22px] font-bold text-ink">{bar.serial_number}</h2>
            </div>
          </div>
          <OnChainBadge bar={bar} />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Answer
            q="Recorded on blockchain?"
            a={rejected ? 'No — rejected' : onChain ? 'Yes' : 'Not yet'}
            tone={rejected ? 'bad' : onChain ? 'ok' : 'warn'}
            sub={onChain ? (recordTx?.onchain?.block_number != null ? `In block #${recordTx.onchain.block_number}` : when(bar.verified_at)) : rejected ? undefined : 'Awaiting compliance verification'}
          />
          <Answer
            q="Minted as IGLD?"
            a={minted <= 0 ? 'No' : pct >= 99.999 ? 'Fully' : 'Partly'}
            tone={minted <= 0 ? 'warn' : 'ok'}
            sub={`${grams(minted)} of ${grams(fine)}`}
          />
          <Answer q="Still available to mint" a={grams(onChain ? remaining : 0)} tone="neutral" sub={onChain ? `${(100 - pct).toFixed(2)}% of the bar` : 'Not on blockchain yet'} />
        </div>
        <ProgressBar className="mt-5" value={pct} label="Minted" rightLabel={`${pct.toFixed(2)}%`} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card title="Journey">
          <StepList steps={steps} />
        </Card>
        <Card title="Details">
          <dl className="-my-3 divide-y divide-line-subtle">
            <Row k="Fine gold">{grams(bar.fine_weight_grams)}</Row>
            <Row k="Gross weight">{grams(bar.gross_weight_grams)}</Row>
            <Row k="Purity">{purity ? `${purity.karat} · ${purity.code}` : '—'}</Row>
            <Row k="Vault">{vault ? `${vault.name}, ${vault.city}` : '—'}</Row>
            <Row k="Refiner">{refiner?.name ?? '—'}</Row>
            <Row k="Pledged elsewhere">{bar.is_encumbered ? 'Yes' : 'No'}</Row>
            <Row k="Blockchain bar ID">
              <CopyableHex value={bar.onchain_bar_id} />
            </Row>
            <Row k="Certificate fingerprint">
              <CopyableHex value={bar.assay_doc_hash} />
            </Row>
          </dl>
        </Card>
      </div>

      <Card title="Transactions for this bar" subtitle={`${related.length || barMints.length} on the blockchain`} noPadding>
        {related.length ? (
          <TxList txs={related} onOpen={onOpenTx} />
        ) : barMints.length || bar.tx_hash ? (
          <ul className="divide-y divide-line-subtle">
            {[...(bar.tx_hash ? [{ h: bar.tx_hash, l: 'Gold bar recorded', g: '' }] : []), ...barMints.map((m) => ({ h: m.tx_hash, l: 'IGLD minted', g: grams(m.minted_grams) }))].map((r) => (
              <li key={r.h}>
                <button type="button" onClick={() => onOpenTx(r.h)} className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-left hover:bg-raised/70">
                  <span>
                    <span className="block text-[13.5px] font-semibold text-ink">{r.l}</span>
                    <span className="font-mono text-[11.5px] text-brand-blue">{shortHash(r.h)}</span>
                  </span>
                  <span className="num text-[13px] font-semibold text-ink">{r.g}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState icon={<Clock size={18} />} title="No blockchain transactions yet" sub="This bar appears here once a compliance checker verifies it." />
          </div>
        )}
      </Card>
    </div>
  )
}

const Answer = ({ q, a, sub, tone }: { q: string; a: string; sub?: ReactNode; tone: 'ok' | 'warn' | 'bad' | 'neutral' }) => (
  <div
    className={clsx(
      'rounded-xl border px-4 py-3.5',
      tone === 'ok' && 'border-ok/20 bg-[var(--gp-success-tint)]',
      tone === 'warn' && 'border-warn/20 bg-[var(--gp-warning-tint)]',
      tone === 'bad' && 'border-bad/20 bg-[var(--gp-danger-tint)]',
      tone === 'neutral' && 'border-line bg-raised',
    )}
  >
    <p className="text-[12px] text-muted">{q}</p>
    <p
      className={clsx(
        'num mt-0.5 font-display text-[20px] font-bold',
        tone === 'ok' && 'text-[var(--gp-success-ink)]',
        tone === 'warn' && 'text-[var(--gp-warning-ink)]',
        tone === 'bad' && 'text-[var(--gp-danger-ink)]',
        tone === 'neutral' && 'text-ink',
      )}
    >
      {a}
    </p>
    {sub && <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p>}
  </div>
)

function TxResult({
  hash,
  bars,
  chainId,
  onOpenBar,
  onClear,
}: {
  hash: string
  bars: GoldBar[]
  chainId?: number
  onOpenBar: (b: GoldBar) => void
  onClear: () => void
}) {
  const q = useExplorerGet<BlockchainTransaction>(`${BLOCKCHAIN_TXS}/${encodeURIComponent(hash)}`, Boolean(hash))
  const tx = q.data
  const [showTech, setShowTech] = useState(false)

  if (q.isLoading) return <Card><Skeleton /></Card>
  if (q.isError || !tx)
    return (
      <Card>
        <div className="flex flex-col items-center py-8 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--gp-warning-tint)] text-warn">
            <AlertTriangle size={20} />
          </span>
          <p className="mt-3 font-display text-[16px] font-bold text-ink">Transaction Not Found</p>
          <p className="mt-1 max-w-md break-all font-mono text-[12px] text-subtle">{hash}</p>
          <button type="button" onClick={onClear} className="mt-4 cursor-pointer rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold text-forest hover:bg-raised">
            Clear selection
          </button>
        </div>
      </Card>
    )

  const confirmed = tx.onchain?.status === 'CONFIRMED' || tx.onchain?.verified_onchain
  const bar = tx.entity_type === 'GOLD_BAR' ? bars.find((b) => String(b.id) === String(tx.entity_id)) : undefined
  const Icon = actionIcon(tx.action)

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--gp-brand-tint)] text-forest">
              <Icon size={24} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-subtle">Transaction</p>
              <h2 className="font-display text-[22px] font-bold text-ink">{plainAction(tx.action)}</h2>
            </div>
          </div>
          <span
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold',
              confirmed ? 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)]' : 'bg-[var(--gp-warning-tint)] text-[var(--gp-warning-ink)]',
            )}
          >
            {confirmed ? <CheckCircle2 size={13} /> : <Clock size={13} />}
            {confirmed ? 'Confirmed' : 'Unconfirmed'}
          </span>
        </div>

        <dl className="mt-5 divide-y divide-line-subtle border-t border-line-subtle">
          <Row k="Transaction hash">
            <CopyableHex value={tx.tx_hash} full />
            {explorerTxUrl(chainId, tx.tx_hash) && (
              <a
                href={explorerTxUrl(chainId, tx.tx_hash)!}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-blue hover:underline"
              >
                View on Etherscan ↗
              </a>
            )}
          </Row>
          <Row k="Block">{blockFmt(tx.onchain?.block_number)}{tx.onchain?.confirmations ? ` · ${tx.onchain.confirmations} confirmations` : ''}</Row>
          <Row k="Time">{when(tx.onchain?.block_timestamp ?? tx.created_at)}</Row>
          {n(tx.amount_grams) > 0 && <Row k="Gold">{grams(tx.amount_grams)}</Row>}
          {n(tx.amount_pkr) > 0 && <Row k="Rupee value">{pkr(tx.amount_pkr)}</Row>}
          {bar && (
            <Row k="Gold bar">
              <button type="button" onClick={() => onOpenBar(bar)} className="cursor-pointer font-mono font-semibold text-brand-blue hover:underline">
                {bar.serial_number}
              </button>
            </Row>
          )}
          <Row k="Done by">{tx.actor_email ?? 'system'}</Row>
          <Row k="Smart contract">{tx.onchain?.contract_name ?? '—'}</Row>
          <Row k="Sent from">
            <CopyableHex value={tx.onchain?.from_address} />
          </Row>
        </dl>
      </Card>

      <div className="rounded-2xl border border-line bg-paper shadow-[var(--gp-shadow-card)]">
        <button
          type="button"
          onClick={() => setShowTech((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left sm:px-6"
          aria-expanded={showTech}
        >
          <span>
            <span className="block font-display text-[15px] font-bold text-ink">Technical details</span>
            <span className="text-[12px] text-subtle">Processing stages, gas, logs and raw receipt</span>
          </span>
          <ChevronRight size={17} className={clsx('text-subtle transition-transform', showTech && 'rotate-90')} />
        </button>
        {showTech && (
          <div className="border-t border-line-subtle">
            <LifecycleInspector tx={tx} />
          </div>
        )}
      </div>
    </div>
  )
}

function WalletResult({
  address,
  txs,
  mints,
  onOpenTx,
}: {
  address: string
  txs: BlockchainTransaction[]
  mints: MintRecord[]
  onOpenTx: (h: string) => void
}) {
  const received = mints.reduce((a, m) => a + n(m.minted_grams), 0)
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--gp-brand-tint)] text-forest">
            <Wallet size={24} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] text-subtle">Wallet address</p>
            <CopyableHex value={address} full className="!text-[15px] font-semibold text-ink" />
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Answer q="Transactions" a={intFmt(txs.length)} tone="neutral" />
          <Answer q="IGLD minted to this wallet" a={grams(received)} tone="neutral" sub={`${mints.length} mint${mints.length === 1 ? '' : 's'}`} />
        </div>
      </Card>
      <Card title="Transactions" noPadding>
        <TxList txs={txs} onOpen={onOpenTx} />
      </Card>
    </div>
  )
}

import clsx from 'clsx'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Blocks, ShieldCheck } from 'lucide-react'
import { BLOCKCHAIN_SUMMARY, KPIS, useGet } from '../../queries'
import { KpiTile, PageHeader, TxHashBadge } from '../../components/ui'
import { blockFmt, grams, intFmt, n, pkr, rpcDisplay, when } from '../../lib/formatters'
import type { BlockchainSummary } from '../../types/blockchain'

export function Overview() {
  const { data: k, isLoading, error } = useGet(KPIS)
  const { data: chain, isLoading: chainLoading } = useGet<BlockchainSummary>(BLOCKCHAIN_SUMMARY)
  const ld = (v: string) => (isLoading ? '…' : v)

  return (
    <>
      <PageHeader title="Proof of Reserve" sub="Verified vault gold versus IGLD in circulation." />
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-bad/10 p-4 text-sm text-bad">
          {(error as Error).message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile label="Vault gold (verified)" value={ld(grams(k?.total_verified_vault_grams))} />
        <KpiTile label="IGLD in circulation" value={ld(grams(k?.total_minted_igld_grams))} hint="1 IGLD = 1 g" />
        <KpiTile
          accent
          label="Backing ratio"
          value={ld(`${n(k?.backing_ratio_percent).toFixed(1)}%`)}
          hint={n(k?.backing_ratio_percent) >= 100 ? 'Fully backed' : 'Review required'}
        />
        <KpiTile label="Gold rate / gram" value={ld(pkr(k?.live_pkr_per_gram))} />
      </div>

      {/* Live Blockchain Telemetry Strip */}
      <section
        aria-label="Live blockchain summary"
        className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-forest bg-ink px-5 py-4 text-white"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-forest text-gold-soft">
            <Blocks size={16} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium',
                  chain?.chain_connected
                    ? 'border-ok/40 bg-ok/20 text-[#8CE0B8]'
                    : 'border-warn/40 bg-warn/20 text-gold-soft',
                )}
              >
                <span
                  className={clsx(
                    'h-1.5 w-1.5 rounded-full',
                    chain?.chain_connected ? 'bg-[#8CE0B8]' : 'bg-gold',
                  )}
                />
                {chainLoading ? 'SYNCING LEDGER' : chain?.chain_connected ? 'EVM ONLINE' : 'EVM OFFLINE'}
              </span>
              <span className="num font-mono text-xs text-white/80">
                {rpcDisplay(chain?.rpc_url)} · Chain {chain?.chain_id ?? 31337} ·{' '}
                {chain ? blockFmt(chain.latest_block) : 'Block …'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              Live permissioned smart-contract receipts &amp; 5-stage custody lifecycle verification
            </p>
          </div>
        </div>

        <div className="num flex flex-wrap items-center gap-6 font-mono text-xs">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/55">On-Chain Txs</p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {chain ? intFmt(chain.total_blockchain_transactions) : '…'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/55">Cumulative Events</p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {chain ? intFmt(chain.total_cumulative_transactions) : '…'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/55">IGLD Volume</p>
            <p className="mt-0.5 text-sm font-semibold text-gold-soft">
              {chain ? grams(chain.volume?.total_igld_volume_grams) : '…'}
            </p>
          </div>
          <Link
            to="/app/blockchain"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 font-sans text-xs font-medium text-ink transition-colors hover:bg-gold-deep hover:text-white"
          >
            Open Explorer <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <section className="mt-6 rounded-[14px] border border-line bg-paper">
        <h2 className="flex items-center gap-2 border-b border-line p-4 font-medium">
          <ShieldCheck size={16} className="text-ok" /> Recent activity
        </h2>
        {!k?.recent_audit_txs?.length ? (
          <p className="p-6 text-sm text-muted">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {k.recent_audit_txs.map((t: any) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <span>
                  <b>{t.action}</b>{' '}
                  <span className="text-muted">
                    · {t.module} · {t.actor_email ?? 'system'} · {when(t.created_at)}
                  </span>
                </span>
                {t.tx_hash && <TxHashBadge hash={t.tx_hash} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, X } from 'lucide-react'
import { BLOCKCHAIN_TXS, useGet } from '../../queries'
import { Tag } from '../../components/ui'
import { INSPECT_TX_EVENT } from '../../lib/navigation'
import { normalizeTransactions, type BlockchainTransaction } from '../../types/blockchain'
import { LifecycleInspector } from './lifecycle-inspector'

/**
 * Clean On-Demand Receipt Modal Drawer:
 * Keeps pages spacious and uncluttered while allowing any 0x transaction badge on ANY screen
 * to open its live 5-Stage EVM Receipt immediately without leaving the user's workflow.
 */
export function LiveChainDock() {
  const [drawerTxHash, setDrawerTxHash] = useState<string>('')

  useEffect(() => {
    const onInspect = (e: Event) => {
      const hash = (e as CustomEvent<string>).detail
      if (hash && !window.location.pathname.includes('/app/blockchain')) {
        setDrawerTxHash(hash)
      }
    }
    window.addEventListener(INSPECT_TX_EVENT, onInspect)
    return () => window.removeEventListener(INSPECT_TX_EVENT, onInspect)
  }, [])

  const txsQ = useGet<BlockchainTransaction[]>(
    `${BLOCKCHAIN_TXS}?limit=60`,
    Boolean(drawerTxHash),
  )
  const detailQ = useGet<BlockchainTransaction>(
    `/api/blockchain/transactions/${encodeURIComponent(drawerTxHash)}`,
    Boolean(drawerTxHash),
  )

  const txs = useMemo(() => normalizeTransactions(txsQ.data), [txsQ.data])
  const selectedTx =
    detailQ.data ??
    txs.find((t) => t.tx_hash?.toLowerCase() === drawerTxHash.toLowerCase()) ??
    null

  if (!drawerTxHash) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="On-Chain Transaction Receipt"
      onClick={() => setDrawerTxHash('')}
    >
      <div
        className="flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-ivory p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <Tag v={selectedTx?.onchain?.status ?? 'SYNCING'} />
            <span className="text-xs font-bold text-ink">On-Chain Receipt Inspector</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/app/blockchain"
              search={{ tx: drawerTxHash } as any}
              onClick={() => setDrawerTxHash('')}
              className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-paper px-3 py-1.5 text-xs font-semibold text-forest hover:bg-raised"
            >
              Open Full Explorer <ArrowUpRight size={12} />
            </Link>
            <button
              type="button"
              onClick={() => setDrawerTxHash('')}
              aria-label="Close receipt inspector"
              className="cursor-pointer rounded-lg border border-line bg-paper p-1.5 text-ink hover:bg-raised"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <LifecycleInspector
          tx={selectedTx}
          queriedHash={drawerTxHash}
          detailError={detailQ.error}
          isLoadingDetail={detailQ.isLoading || detailQ.isFetching}
          onClose={() => setDrawerTxHash('')}
        />
      </div>
    </div>
  )
}

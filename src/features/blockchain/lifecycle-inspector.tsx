import clsx from 'clsx'
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FileCode2, Layers, ShieldCheck } from 'lucide-react'
import { CopyableHex, Tag } from '../../components/ui'
import {
  actionLabel,
  blockFmt,
  grams,
  gweiFmt,
  intFmt,
  n,
  pkr,
  whenFull,
} from '../../lib/formatters'
import { normalizeLifecycle, type BlockchainTransaction } from '../../types/blockchain'

export function LifecycleInspector({
  tx,
  queriedHash,
  detailError,
  isLoadingDetail,
  onClose,
}: {
  tx: BlockchainTransaction | null
  queriedHash?: string
  detailError?: unknown
  isLoadingDetail?: boolean
  onClose?: () => void
}) {
  if (!tx) {
    if (queriedHash && isLoadingDetail) {
      return (
        <aside
          aria-label="Transaction lifecycle inspector"
          className="rounded-[14px] border border-line bg-paper p-6 text-sm text-muted"
        >
          <p className="font-medium text-ink">Querying on-chain receipt…</p>
          <p className="mt-1 break-all font-mono text-xs text-muted">{queriedHash}</p>
        </aside>
      )
    }

    if (queriedHash) {
      return (
        <aside
          role="alert"
          aria-label="Transaction not found"
          className="rounded-[14px] border border-bad/30 bg-paper p-5 shadow-[0_1px_0_rgba(11,31,26,.04)]"
        >
          <div className="flex items-center gap-2 text-bad">
            <AlertTriangle size={16} />
            <h3 className="text-xs font-semibold uppercase tracking-wider">Transaction Not Found</h3>
          </div>
          <p className="mt-2 text-sm text-body">
            No matching EVM receipt or audit ledger record exists for the requested hash:
          </p>
          <div className="mt-2.5 rounded-lg border border-line bg-ivory p-2.5">
            <CopyableHex value={queriedHash} full className="text-ink" />
          </div>
          {Boolean(detailError) && (
            <p className="mt-2 text-xs text-muted">{(detailError as Error)?.message}</p>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mt-4 inline-flex items-center rounded-lg border border-line bg-ivory px-3 py-1.5 text-xs font-medium text-ink hover:border-gold"
            >
              Clear selection
            </button>
          )}
        </aside>
      )
    }

    return (
      <div className="rounded-[14px] border border-line bg-paper p-6 text-sm text-muted">
        Select any blockchain transaction from the ledger table to inspect its 5-stage custody &amp; settlement
        lifecycle and live EVM block receipt.
      </div>
    )
  }

  const oc = tx.onchain ?? {
    verified_onchain: false,
    status: 'UNVERIFIED_OFFLINE',
    block_number: null,
    block_hash: null,
    block_timestamp: null,
    from_address: null,
    to_address: null,
    contract_name: null,
    gas_used: null,
    confirmations: 0,
    log_count: 0,
    nonce: null,
  }

  const stages = normalizeLifecycle(tx.lifecycle, oc.block_number)
  const logs = tx.raw_receipt?.logs ?? []
  const hasGrams = tx.amount_grams !== null && tx.amount_grams !== undefined && n(tx.amount_grams) > 0
  const hasPkr = tx.amount_pkr !== null && tx.amount_pkr !== undefined && n(tx.amount_pkr) > 0

  return (
    <aside
      aria-label="Transaction lifecycle inspector"
      className="rounded-[14px] border border-line bg-paper shadow-[0_1px_0_rgba(11,31,26,.04)]"
    >
      {/* Inspector Header */}
      <div className="border-b border-line bg-ink p-5 text-white rounded-t-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-xs font-medium',
                oc.status === 'CONFIRMED'
                  ? 'border-ok/40 bg-ok/20 text-[#8CE0B8]'
                  : oc.status === 'REVERTED'
                    ? 'border-bad/40 bg-bad/20 text-[#F6A69B]'
                    : 'border-warn/40 bg-warn/20 text-gold-soft',
              )}
            >
              <span
                className={clsx(
                  'h-1.5 w-1.5 rounded-full',
                  oc.status === 'CONFIRMED' ? 'bg-[#8CE0B8]' : oc.status === 'REVERTED' ? 'bg-bad' : 'bg-gold',
                )}
              />
              {oc.status.replaceAll('_', ' ')}
            </span>
            <span className="rounded border border-white/15 bg-forest px-2 py-0.5 font-mono text-xs text-gold-soft">
              {tx.module}
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-white/15 px-2 py-0.5 text-xs text-white/70 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        <h3 className="mt-3 font-display text-xl text-white">{actionLabel(tx.action)}</h3>
        <p className="mt-0.5 text-xs text-white/65">
          Actor: <span className="font-mono text-white/90">{tx.actor_email ?? 'protocol-relayer'}</span>
          {tx.entity_type && (
            <>
              {' '}
              · Entity:{' '}
              <span className="font-mono text-white/90">
                {tx.entity_type} {tx.entity_id ?? ''}
              </span>
            </>
          )}
        </p>

        <div className="mt-3 rounded-lg border border-white/10 bg-forest/75 p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-gold-soft/80">Transaction Hash</p>
          <div className="mt-1">
            <CopyableHex value={tx.tx_hash} full className="text-white hover:text-gold-soft" />
          </div>
        </div>

        {(hasGrams || hasPkr) && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-lg border border-white/10 bg-forest/40 p-2.5">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60">Bullion / Token Weight</p>
              <p className="num mt-0.5 font-mono text-sm font-medium text-gold-soft">
                {hasGrams ? grams(tx.amount_grams) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60">Fiduciary PKR Value</p>
              <p className="num mt-0.5 font-mono text-sm font-medium text-white">
                {hasPkr ? pkr(tx.amount_pkr) : '—'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 5-Stage Lifecycle Stepper */}
      <div className="border-b border-line p-5">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
            <ShieldCheck size={14} className="text-ok" /> 5-Stage Transaction Lifecycle
          </h4>
          <span className="font-mono text-xs text-muted">
            {stages.filter((s) => s.status === 'COMPLETED').length}/{stages.length} Completed
          </span>
        </div>

        <ol className="space-y-0">
          {stages.map((st, idx) => {
            const isLast = idx === stages.length - 1
            const statusUpper = (st.status ?? 'PENDING').toUpperCase()
            const isDone = statusUpper === 'COMPLETED'
            const isFail = statusUpper === 'FAILED'
            return (
              <li key={`${st.stage}-${idx}`} className="relative flex gap-3.5">
                {/* Timeline rail + node */}
                <div className="flex flex-col items-center">
                  <span
                    className={clsx(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs',
                      isDone
                        ? 'border-ok bg-ok text-white'
                        : isFail
                          ? 'border-bad bg-bad text-white'
                          : 'border-warn/40 bg-warn/10 text-warn',
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 size={13} />
                    ) : isFail ? (
                      <AlertTriangle size={13} />
                    ) : (
                      <Clock size={13} />
                    )}
                  </span>
                  {!isLast && (
                    <span
                      className={clsx('my-1 w-px flex-1 min-h-[22px]', isDone ? 'bg-ok/40' : 'bg-line')}
                    />
                  )}
                </div>

                {/* Stage content */}
                <div className={clsx('min-w-0 flex-1', !isLast && 'pb-4')}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink">
                      <span className="mr-1.5 font-mono text-xs text-muted">{idx + 1}.</span>
                      {st.label}
                    </span>
                    <Tag v={st.status} />
                  </div>
                  <div className="num mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-muted">
                    <span>{whenFull(st.timestamp)}</span>
                    {st.actor && <span>· {st.actor}</span>}
                  </div>
                  {st.detail && <p className="mt-1 text-xs leading-relaxed text-body/80">{st.detail}</p>}
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Live EVM Block Receipt Telemetry */}
      <div className="border-b border-line p-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
            <Layers size={14} className="text-gold-deep" /> Live EVM Receipt Verification
          </h4>
          {isLoadingDetail && <span className="font-mono text-[11px] text-muted">Syncing receipt…</span>}
        </div>

        {/* From -> To Contract Call Routing */}
        <div className="mb-3 rounded-lg border border-line bg-ivory/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted">From (Relayer Signer)</p>
              <CopyableHex value={oc.from_address} className="mt-0.5 text-ink" />
            </div>
            <ArrowRight size={14} className="shrink-0 text-gold-deep" />
            <div className="min-w-0 text-right">
              <p className="text-[10px] uppercase tracking-wider text-muted">
                Target Contract {oc.contract_name ? `(${oc.contract_name})` : ''}
              </p>
              <CopyableHex value={oc.to_address} className="mt-0.5 justify-end text-forest" />
            </div>
          </div>
        </div>

        <dl className="num grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-xs">
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Block Height</dt>
            <dd className="mt-0.5 font-mono font-medium text-ink">{blockFmt(oc.block_number)}</dd>
          </div>
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Confirmations</dt>
            <dd className="mt-0.5 font-mono font-medium text-ink">
              {oc.verified_onchain ? `${intFmt(oc.confirmations)} blocks` : '0 (Unverified)'}
            </dd>
          </div>
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Gas Used</dt>
            <dd className="mt-0.5 font-mono font-medium text-ink">
              {oc.gas_used !== null && oc.gas_used !== undefined ? intFmt(oc.gas_used) : '—'}
            </dd>
          </div>
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Signer Nonce / Tx Idx</dt>
            <dd className="mt-0.5 font-mono font-medium text-ink">
              {oc.nonce ?? '—'} / {tx.raw_receipt?.transaction_index ?? 0}
            </dd>
          </div>
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Block Timestamp</dt>
            <dd className="mt-0.5 font-mono text-ink">{whenFull(oc.block_timestamp ?? tx.created_at)}</dd>
          </div>
          <div className="bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Effective Gas Price</dt>
            <dd className="mt-0.5 font-mono text-ink">{gweiFmt(tx.raw_receipt?.effective_gas_price)}</dd>
          </div>
          <div className="col-span-2 bg-paper p-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-muted">Block Hash</dt>
            <dd className="mt-0.5">
              <CopyableHex value={oc.block_hash} full className="text-ink" />
            </dd>
          </div>
          {tx.raw_receipt?.input_preview && (
            <div className="col-span-2 bg-paper p-2.5">
              <dt className="text-[10px] uppercase tracking-wider text-muted">Calldata Input Preview</dt>
              <dd className="mt-0.5 break-all font-mono text-[11px] text-muted">
                {tx.raw_receipt.input_preview}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Emitted Event Logs */}
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
            <FileCode2 size={14} className="text-forest" /> Emitted Smart Contract Logs
          </h4>
          <span className="rounded border border-line bg-ivory px-2 py-0.5 font-mono text-xs text-forest">
            {logs.length || oc.log_count || 0} log(s)
          </span>
        </div>

        {logs.length === 0 ? (
          <p className="rounded-lg border border-line bg-ivory/50 p-3 text-xs text-muted">
            {oc.log_count > 0
              ? `${oc.log_count} event log(s) emitted on-chain.`
              : 'No decoded event log topics recorded for this transaction.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {logs.map((lg) => (
              <div key={lg.log_index} className="rounded-lg border border-line bg-ivory/60 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-1.5">
                  <span className="font-mono font-medium text-ink">
                    Log #{lg.log_index}
                    {lg.event_name ? ` · ${lg.event_name}` : ''}
                  </span>
                  <CopyableHex value={lg.address} className="text-forest" />
                </div>
                {lg.topics?.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {lg.topics.map((t, idx) => (
                      <div key={`${lg.log_index}-${idx}`} className="flex items-start gap-2 font-mono text-[11px]">
                        <span className="shrink-0 rounded bg-paper px-1.5 py-0.5 text-[10px] text-muted border border-line">
                          topic[{idx}]
                        </span>
                        <span className="break-all text-body">{t}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

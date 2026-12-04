import { useState } from 'react'
import clsx from 'clsx'
import type { CumulativeSeriesPoint } from '../../types/blockchain'
import { actionLabel, blockFmt, grams, intFmt, n, shortHash, when } from '../../lib/formatters'

export type ChartMode = 'dual' | 'txs' | 'volume'

export function CumulativeLedgerChart({
  series,
  onSelectTx,
}: {
  series: CumulativeSeriesPoint[]
  onSelectTx?: (txHash: string) => void
}) {
  const [mode, setMode] = useState<ChartMode>('dual')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const pts = Array.isArray(series) ? series : []
  const active = hoverIdx !== null && pts[hoverIdx] ? pts[hoverIdx] : pts[pts.length - 1] ?? null

  const W = 760
  const H = 244
  const padL = 52
  const padR = mode === 'dual' ? 58 : 20
  const padT = 18
  const padB = 34
  const innerW = W - padL - padR
  const innerH = H - padT - padB

  const maxTxs = Math.max(1, ...pts.map((p) => n(p.cumulative_tx_count)))
  const maxVol = Math.max(1, ...pts.map((p) => n(p.cumulative_volume_grams)))

  const xAt = (i: number) => {
    if (pts.length <= 1) return padL + innerW / 2
    return padL + (i / (pts.length - 1)) * innerW
  }
  const yTxAt = (v: number) => padT + innerH - (Math.max(0, v) / maxTxs) * innerH
  const yVolAt = (v: number) => padT + innerH - (Math.max(0, v) / maxVol) * innerH

  const buildPath = (yFn: (p: CumulativeSeriesPoint) => number) => {
    if (pts.length === 0) return ''
    if (pts.length === 1) {
      const y = yFn(pts[0])
      return `M ${padL} ${y} L ${padL + innerW} ${y}`
    }
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yFn(p).toFixed(1)}`).join(' ')
  }

  const buildArea = (yFn: (p: CumulativeSeriesPoint) => number) => {
    if (pts.length === 0) return ''
    const baseline = padT + innerH
    if (pts.length === 1) {
      const y = yFn(pts[0])
      return `M ${padL} ${baseline} L ${padL} ${y} L ${padL + innerW} ${y} L ${padL + innerW} ${baseline} Z`
    }
    const line = buildPath(yFn)
    return `${line} L ${xAt(pts.length - 1).toFixed(1)} ${baseline} L ${xAt(0).toFixed(1)} ${baseline} Z`
  }

  const txLine = buildPath((p) => yTxAt(n(p.cumulative_tx_count)))
  const txArea = buildArea((p) => yTxAt(n(p.cumulative_tx_count)))
  const volLine = buildPath((p) => yVolAt(n(p.cumulative_volume_grams)))
  const volArea = buildArea((p) => yVolAt(n(p.cumulative_volume_grams)))

  const gridRatios = [0, 0.25, 0.5, 0.75, 1]

  return (
    <div className="rounded-[14px] border border-line bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3.5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">On-Chain Progression</p>
          <h2 className="mt-0.5 font-display text-xl text-ink">Cumulative Transactions &amp; Gold Volume</h2>
        </div>
        <div
          role="tablist"
          aria-label="Chart metric view"
          className="inline-flex rounded-lg border border-line bg-ivory p-0.5 text-xs"
        >
          {(
            [
              ['dual', 'Dual Overlay'],
              ['txs', 'Cumulative Txs'],
              ['volume', 'Gold Volume (g)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={clsx(
                'rounded-md px-2.5 py-1.5 font-medium transition-colors',
                mode === id ? 'bg-ink text-gold-soft' : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Telemetry Crosshair Readout Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-line bg-ivory/70 px-3 py-2 text-xs">
        {active ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-medium text-ink">#{active.index}</span>
              <span className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-forest">
                {blockFmt(active.block_number)}
              </span>
              <span className="font-medium text-ink">{actionLabel(active.action)}</span>
              <span className="text-muted">· {active.module}</span>
              <span className="font-mono text-muted">· {when(active.timestamp)}</span>
            </div>
            <div className="num flex flex-wrap items-center gap-4 font-mono">
              <span className="inline-flex items-center gap-1.5 text-forest">
                <span className="h-2 w-2 rounded-full bg-forest" />
                Txs: <b>{intFmt(active.cumulative_tx_count)}</b>
              </span>
              <span className="inline-flex items-center gap-1.5 text-gold-deep">
                <span className="h-2 w-2 rounded-full bg-gold" />
                Vol: <b>{grams(active.cumulative_volume_grams)}</b>
                {n(active.delta_grams) > 0 && (
                  <span className="text-muted">(+{grams(active.delta_grams)})</span>
                )}
              </span>
              {active.tx_hash && (
                <button
                  type="button"
                  onClick={() => onSelectTx?.(active.tx_hash)}
                  className="underline decoration-gold/60 underline-offset-2 hover:text-ink"
                >
                  {shortHash(active.tx_hash)}
                </button>
              )}
            </div>
          </>
        ) : (
          <span className="text-muted">No cumulative ledger events recorded yet.</span>
        )}
      </div>

      {pts.length === 0 ? (
        <div className="mt-4 flex h-52 items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted">
          Awaiting initial on-chain transactions to render cumulative curve.
        </div>
      ) : (
        <div className="mt-3">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full select-none overflow-visible"
            role="img"
            aria-label="Cumulative blockchain transactions and gold volume chart"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal hairline grid & Y-axis ticks */}
            {gridRatios.map((r) => {
              const y = padT + innerH - r * innerH
              const leftVal =
                mode === 'volume' ? `${Math.round(r * maxVol)}g` : intFmt(Math.round(r * maxTxs))
              const rightVal = `${Math.round(r * maxVol)}g`
              return (
                <g key={r}>
                  <line
                    x1={padL}
                    x2={padL + innerW}
                    y1={y}
                    y2={y}
                    stroke="#E4DDCB"
                    strokeWidth={1}
                    strokeDasharray={r === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#6B7468] font-mono text-[10px]"
                  >
                    {leftVal}
                  </text>
                  {mode === 'dual' && (
                    <text
                      x={padL + innerW + 8}
                      y={y + 4}
                      textAnchor="start"
                      className="fill-[#8F6A27] font-mono text-[10px]"
                    >
                      {rightVal}
                    </text>
                  )}
                </g>
              )
            })}

            {/* Cumulative Transactions Series (Forest Ink) */}
            {(mode === 'txs' || mode === 'dual') && (
              <g>
                <path d={txArea} fill="#12352C" fillOpacity={0.07} />
                <path d={txLine} fill="none" stroke="#12352C" strokeWidth={2.25} strokeLinejoin="round" />
              </g>
            )}

            {/* Cumulative Gold Volume Series (Bullion Gold) */}
            {(mode === 'volume' || mode === 'dual') && (
              <g>
                <path d={volArea} fill="#B8893B" fillOpacity={mode === 'volume' ? 0.12 : 0.06} />
                <path
                  d={volLine}
                  fill="none"
                  stroke="#B8893B"
                  strokeWidth={2.25}
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Hover crosshair */}
            {hoverIdx !== null && pts[hoverIdx] && (
              <line
                x1={xAt(hoverIdx)}
                x2={xAt(hoverIdx)}
                y1={padT}
                y2={padT + innerH}
                stroke="#0B1F1A"
                strokeWidth={1}
                strokeDasharray="2 2"
              />
            )}

            {/* Data vertices & hit zones */}
            {pts.map((p, i) => {
              const cx = xAt(i)
              const cyTx = yTxAt(n(p.cumulative_tx_count))
              const cyVol = yVolAt(n(p.cumulative_volume_grams))
              const isSelected = hoverIdx === i || (hoverIdx === null && i === pts.length - 1)
              const sliceW = pts.length <= 1 ? innerW : innerW / pts.length
              return (
                <g key={`${p.index}-${p.tx_hash}`}>
                  {(mode === 'txs' || mode === 'dual') && (
                    <circle
                      cx={cx}
                      cy={cyTx}
                      r={isSelected ? 4.5 : 2.75}
                      fill={isSelected ? '#0B1F1A' : '#12352C'}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  )}
                  {(mode === 'volume' || mode === 'dual') && (
                    <circle
                      cx={cx}
                      cy={cyVol}
                      r={isSelected ? 4.5 : 2.75}
                      fill="#B8893B"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  )}
                  <rect
                    x={cx - sliceW / 2}
                    y={padT}
                    width={Math.max(12, sliceW)}
                    height={innerH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(i)}
                    onClick={() => p.tx_hash && onSelectTx?.(p.tx_hash)}
                  />
                </g>
              )
            })}

            {/* X-axis boundary labels */}
            {pts.length > 0 && (
              <>
                <text x={padL} y={H - 10} textAnchor="start" className="fill-[#6B7468] font-mono text-[10px]">
                  #{pts[0].index} · {when(pts[0].timestamp)}
                </text>
                {pts.length > 2 && (
                  <text
                    x={padL + innerW / 2}
                    y={H - 10}
                    textAnchor="middle"
                    className="fill-[#6B7468] font-mono text-[10px]"
                  >
                    #{pts[Math.floor(pts.length / 2)].index} ·{' '}
                    {blockFmt(pts[Math.floor(pts.length / 2)].block_number)}
                  </text>
                )}
                {pts.length > 1 && (
                  <text
                    x={padL + innerW}
                    y={H - 10}
                    textAnchor="end"
                    className="fill-[#6B7468] font-mono text-[10px]"
                  >
                    #{pts[pts.length - 1].index} · {blockFmt(pts[pts.length - 1].block_number)}
                  </text>
                )}
              </>
            )}
          </svg>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
            <div className="flex items-center gap-4">
              {(mode === 'txs' || mode === 'dual') && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-forest" /> Cumulative On-Chain Txs (Left Axis)
                </span>
              )}
              {(mode === 'volume' || mode === 'dual') && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Cumulative Gold Volume g{' '}
                  {mode === 'dual' ? '(Right Axis)' : '(Left Axis)'}
                </span>
              )}
            </div>
            <span>Click any vertex to inspect its 5-stage lifecycle</span>
          </div>
        </div>
      )}
    </div>
  )
}

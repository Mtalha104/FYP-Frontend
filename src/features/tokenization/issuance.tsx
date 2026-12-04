import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Coins, Globe2, RefreshCw, Sparkles, TrendingUp } from 'lucide-react'
import { LIVE_GOLD, useGet, usePost } from '../../queries'
import { BARS } from '../vault/vault'
import {
  Button,
  Card,
  Chip,
  CopyableHex,
  Field,
  HeroTile,
  PageHeader,
  ProgressBar,
  Result,
  Select,
  TxHashBadge,
} from '../../components/ui'
import { grams, pkr, n, when } from '../../lib/formatters'

const MINTS = '/api/tokenization/mints?limit=200'

/**
 * Split Screen 1 (/app/tokenization): Dedicated 1:1 Token Minting Studio
 */
export function Issuance() {
  const bars = useGet<any[]>(BARS)
  const mints = useGet<any[]>(MINTS)
  const mint = usePost('/api/tokenization/mint', [BARS, MINTS])
  const rateQ = useGet('/api/lookups/gold-rate', true, 60_000)
  const rate = n(rateQ.data?.pkr_per_gram)

  const verified = (bars.data ?? []).filter((b: any) => b.status === 'VERIFIED')
  const [barId, setBarId] = useState('')
  const [amt, setAmt] = useState('')

  const bar = verified.find((b: any) => String(b.id) === barId)
  const fineTotal = bar ? n(bar.fine_weight_grams) : 0
  const mintedOnBar = (mints.data ?? [])
    .filter((m: any) => String(m.gold_bar_id) === barId)
    .reduce((s: number, m: any) => s + n(m.minted_grams), 0)
  // The chain records bars in whole milligrams, so mint amounts use 3 decimals
  const free = Math.max(0, Math.floor((fineTotal - mintedOnBar) * 1000 + 1e-6) / 1000)
  const over = Number(amt) > free + 1e-9
  const mintedPct = fineTotal > 0 ? (mintedOnBar / fineTotal) * 100 : 0

  const mintList = mints.data ?? []
  const totalMintedAll = mintList.reduce((s: number, m: any) => s + n(m.minted_grams), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Treasury"
        title="Mint IGLD"
        sub="Create IGLD tokens against verified gold bars — one token per gram. You can never mint more than the bar holds."
        right={
          <Link
            to="/app/treasury/oracle"
            className="inline-flex h-[40px] items-center gap-2 rounded-lg border border-line bg-paper px-4 text-xs font-bold text-forest hover:bg-raised"
          >
            <TrendingUp size={14} /> Gold rate →
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[430px_1fr]">
        <Card
          title="New mint"
          subtitle="Choose a verified bar and an amount"
          chip={<Chip>1 IGLD = 1 g</Chip>}
          footer="Minting more than the bar holds is blocked automatically."
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              mint.mutate(
                { gold_bar_id: +barId, ...(amt ? { grams: Number(amt) } : {}) },
                { onSuccess: () => setAmt('') },
              )
            }}
          >
            <Select
              label="Gold bar"
              value={barId}
              onChange={(e) => setBarId(e.target.value)}
              required
            >
              <option value="">Select a bar…</option>
              {verified.map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.serial_number} · {grams(b.fine_weight_grams)}
                </option>
              ))}
            </Select>

            {bar && (
              <div className="gp-dark-canvas !p-4">
                <ProgressBar
                  value={mintedPct}
                  label={<span className="text-white/80">Already minted</span>}
                  rightLabel={<span className="text-gold">{grams(mintedOnBar)} / {grams(fineTotal)}</span>}
                />
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-[var(--gp-brand-on-dark)]">
                    Free to mint: <b className="text-white">{grams(free)}</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAmt(free.toFixed(3))}
                    className="cursor-pointer font-bold text-gold hover:underline"
                  >
                    Use all remaining
                  </button>
                </div>
              </div>
            )}

            <Field
              label="Grams to mint (leave blank for all remaining)"
              type="number"
              step="0.001"
              min="0.001"
              placeholder={bar ? free.toFixed(3) : '0.000'}
              value={amt}
              onChange={(e) => setAmt(e.target.value)}
              error={over ? 'Exceeds unminted fine gold on selected bar.' : undefined}
            />

            {bar && (
              <div className="flex items-center justify-between rounded-xl border border-[var(--gp-accent-gold-border)] bg-gold-soft px-4 py-3 text-[13px]">
                <span className="text-[var(--gp-accent-gold-ink)]">
                  Value at today's price
                  <span className="block text-[11px] opacity-80">{pkr(rate)} / g · live market</span>
                </span>
                <b className="num font-display text-[17px] font-bold text-ink">
                  {pkr((Number(amt) > 0 ? Number(amt) : free) * rate)}
                </b>
              </div>
            )}

            <Button variant="success" size="2xl" disabled={!bar || over} loading={mint.isPending}>
              <Coins size={16} />
              {mint.isPending ? 'Minting…' : 'Mint IGLD'}
            </Button>
            <Result m={mint} successTitle="Minted — tokens added to the treasury" />
          </form>
        </Card>

        {/* Right: Visual Minted Batches Stream (No plain HTML table!) */}
        <div className="space-y-4">
          <HeroTile
            glow
            eyebrow="Total minted"
            figure={`${grams(totalMintedAll)} IGLD`}
            sub={`${mintList.length} mints · ${verified.length} bars available`}
            
          />

          <Card title="Mint history" subtitle="Newest first">
            {mintList.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">Nothing minted yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {mintList.map((r: any) => (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between rounded-xl border border-line-subtle bg-raised/65 p-4 transition-colors hover:border-[var(--gp-border-strong)] hover:bg-paper"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-[var(--gp-brand-tint)] px-2 py-0.5 font-mono text-xs font-bold text-forest">
                        Bar #{r.gold_bar_id}
                      </span>
                      <b className="num font-mono text-base font-extrabold text-[var(--gp-success-ink)]">
                        +{grams(r.minted_grams)}
                      </b>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                      <span>Sent to</span>
                      <CopyableHex value={r.recipient_wallet} className="text-ink" />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-line-subtle pt-2.5 text-[11px] text-muted">
                      <span className="font-mono">{when(r.created_at)}</span>
                      <TxHashBadge hash={r.tx_hash} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

/**
 * Split Screen 2 (/app/treasury/oracle): Dedicated 24K Spot Rate Oracle & Multi-Unit Bullion Converter
 */
export function SpotOracle() {
  const rateQ = useGet('/api/lookups/gold-rate')
  const kpisQ = useGet('/api/dashboard/kpis')
  const liveQ = useGet(LIVE_GOLD, true, 60_000)
  const setRate = usePost('/api/lookups/gold-rate', ['/api/lookups/gold-rate'])
  const sync = usePost('/api/lookups/gold-rate/sync', ['/api/lookups/gold-rate', LIVE_GOLD])
  const live = liveQ.data
  const isLiveSource = String(rateQ.data?.source ?? '').startsWith('LIVE_MARKET')

  const [pk, setPk] = useState('')
  const [convGrams, setConvGrams] = useState('11.664')

  const currentRate = n(rateQ.data?.pkr_per_gram)
  const circulating = n(kpisQ.data?.total_minted_igld_grams)
  const previewNewRate = Number(pk) > 0 ? Number(pk) : currentRate
  const deltaPct = currentRate > 0 ? ((previewNewRate - currentRate) / currentRate) * 100 : 0

  const units = [
    ['1.00 Gram (1 IGLD)', currentRate * 1],
    ['10.00 Grams', currentRate * 10],
    ['1 Tola (11.664 g)', currentRate * 11.664],
    ['1 Troy Ounce (31.1035 g)', currentRate * 31.1035],
    ['1 Kilogram (1,000 g)', currentRate * 1000],
  ] as const

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Treasury"
        title="Gold rate"
        sub="The 24K price per gram used for purchases, portfolio values and cash-outs. It follows the world market automatically; you can override it if needed."
        right={
          <Link
            to="/app/tokenization"
            className="inline-flex h-[40px] items-center gap-1.5 rounded-lg border border-line bg-paper px-4 text-xs font-bold text-forest hover:bg-raised"
          >
            Go to minting <ArrowRight size={14} />
          </Link>
        }
      />

      <div className="gp-hero-tile gp-hero-glow rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-medium text-[var(--gp-brand-on-dark)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Live world market price · 24K
            </p>
            <p className="num mt-1.5 font-display text-[38px] font-bold leading-none tracking-tight text-white">
              {live ? pkr(live.pkr_per_gram) : liveQ.isError ? 'Unavailable' : '…'}
              <span className="ml-2 text-base font-medium text-white/60">/ gram</span>
            </p>
            <p className="mt-2 text-[13px] text-[var(--gp-brand-on-dark)]">
              {live ? (
                <>
                  {pkr(live.pkr_per_tola)} per tola · Gold ${n(live.xau_usd).toLocaleString('en-US', { maximumFractionDigits: 2 })}/oz · $1 = Rs.{' '}
                  {n(live.usd_pkr).toFixed(2)}
                </>
              ) : liveQ.isError ? (
                (liveQ.error as Error).message
              ) : (
                'Fetching market data…'
              )}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={
                isLiveSource
                  ? 'rounded-full bg-emerald-400/15 px-3 py-1 text-[12px] font-semibold text-emerald-300'
                  : 'rounded-full bg-amber-400/15 px-3 py-1 text-[12px] font-semibold text-amber-300'
              }
            >
              {isLiveSource ? 'Platform is using live price' : 'Manual override active'}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="md"
              loading={sync.isPending}
              disabled={!live}
              onClick={() => sync.mutate({})}
              className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/15"
            >
              <RefreshCw size={14} /> Use live price now
            </Button>
          </div>
        </div>
        {live && (
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-4 text-[11.5px] text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <Globe2 size={12} /> Source: {live.provider}
            </span>
            <span>Market time: {when(live.market_time)} UTC</span>
            <span>Refreshes every {Math.round(live.refresh_seconds / 60)} min</span>
            {n(live.premium_pct) > 0 && <span>Includes {n(live.premium_pct)}% local premium</span>}
          </p>
        )}
      </div>
      <Result m={sync} successTitle="Platform rate synced to the live market price" />

      <div className="grid items-start gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card
          title="Manual override"
          subtitle="Overrides the live price for 1 hour, then live pricing resumes"
          
        >
          <div className="gp-hero-tile mb-5 !p-5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-gold">
              Platform rate in use
            </span>
            <p className="num mt-1 font-mono text-3xl font-extrabold text-white">
              {pkr(currentRate)} <span className="text-sm font-medium text-white/70">/ gram</span>
            </p>
            <p className="mt-1 text-xs text-[var(--gp-brand-on-dark)]">
              Value of all IGLD: <b className="text-white">{pkr(circulating * currentRate)}</b>
              {rateQ.data?.effective_at && <> · since {when(rateQ.data.effective_at)}</>}
            </p>
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              setRate.mutate({ pkr_per_gram: Number(pk) }, { onSuccess: () => setPk('') })
            }}
          >
            <Field
              label="New rate (PKR per gram)"
              type="number"
              min="1"
              step="any"
              placeholder="e.g. 30500"
              value={pk}
              onChange={(e) => setPk(e.target.value)}
              required
            />

            <div className="flex flex-wrap gap-1.5">
              {[-500, +500, +1000, +2500].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setPk(String(Math.max(1000, Math.round(currentRate + step))))}
                  className="cursor-pointer rounded-full border border-line bg-raised px-3 py-1 font-mono text-xs font-semibold text-ink hover:border-forest"
                >
                  {step > 0 ? `+${step}` : step} PKR
                </button>
              ))}
            </div>

            {Number(pk) > 0 && (
              <div className="rounded-xl border border-line-subtle bg-raised p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Change</span>
                  <b className={deltaPct >= 0 ? 'text-[var(--gp-success-ink)]' : 'text-bad'}>
                    {deltaPct >= 0 ? '+' : ''}
                    {deltaPct.toFixed(2)}%
                  </b>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted">New value of all IGLD</span>
                  <b className="num font-mono text-ink">{pkr(circulating * previewNewRate)}</b>
                </div>
              </div>
            )}

            <Button variant="primary" size="2xl" loading={setRate.isPending}>
              <Sparkles size={15} />
              {setRate.isPending ? 'Saving…' : 'Set manual rate'}
            </Button>
            <Result m={setRate} successTitle="Rate updated for everyone" />
          </form>
        </Card>

        {/* Multi-Unit Pakistani & LBMA Bullion Reference Matrix */}
        <div className="space-y-5">
          <Card title="Quick values" subtitle="Common weights at the platform rate">
            <div className="grid gap-2.5">
              {units.map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-xl border border-line-subtle bg-raised/70 px-4 py-3"
                >
                  <span className="text-[13px] font-semibold text-ink">{label}</span>
                  <b className="num font-mono text-sm font-extrabold text-forest">{pkr(val)}</b>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Calculator" subtitle="Grams to rupees">
            <Field
              label="Weight (grams)"
              type="number"
              step="0.001"
              min="0"
              value={convGrams}
              onChange={(e) => setConvGrams(e.target.value)}
            />
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[var(--gp-brand-tint-alt)] px-4 py-3">
              <span className="text-xs font-semibold text-forest">Value</span>
              <b className="num font-mono text-lg font-extrabold text-forest">
                {pkr(n(convGrams) * currentRate)}
              </b>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

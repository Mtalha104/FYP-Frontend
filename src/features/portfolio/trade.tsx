import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BadgeCheck, Coins, IdCard, Send, ShieldCheck, Zap } from 'lucide-react'
import clsx from 'clsx'
import { KPIS, useGet, usePost } from '../../queries'
import { Button, Card, Field, PageHeader, Result, Segmented, Tag } from '../../components/ui'
import { grams, n, pkr } from '../../lib/formatters'

const ME = '/api/portfolio/me'
const PRESETS = [10000, 25000, 50000, 100000, 250000]

export function TradeDesk() {
  const [tab, setTab] = useState<'buy' | 'send'>('buy')
  const p = useGet(ME)
  const meQ = useGet('/api/iam/me')
  const kpis = useGet(KPIS).data
  const buy = usePost('/api/portfolio/buy', [ME])
  const xfer = usePost('/api/portfolio/transfer', [ME])

  const [amt, setAmt] = useState('50000')
  const [to, setTo] = useState('')
  const [g, setG] = useState('')

  const balance = n(p.data?.igld_balance_grams)
  const rate = n(p.data?.current_rate_pkr_per_gram) || n(kpis?.live_pkr_per_gram)
  const value = balance * rate
  const kyc = String(meQ.data?.kyc_status ?? '')
  const kycApproved = kyc === 'APPROVED'

  const outGrams = rate > 0 && Number(amt) > 0 ? Number(amt) / rate : 0
  const sendPkrVal = rate > 0 && Number(g) > 0 ? Number(g) * rate : 0
  const overSend = Number(g) > balance + 1e-9

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trade"
        title="Buy & send gold"
        sub="Buy gold with rupees, or send it instantly to another verified Amanat user."
        right={
          <Link to="/app/portfolio" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:text-brand-blue">
            View portfolio <ArrowRight size={14} />
          </Link>
        }
      />

      {!kycApproved && meQ.data && (
        <Link
          to="/app/kyc"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--gp-accent-gold-border)] bg-gold-soft px-5 py-3.5 text-[13.5px] text-[var(--gp-accent-gold-ink)] hover:shadow-[var(--gp-shadow-hover)]"
        >
          <IdCard size={18} />
          <span className="flex-1">
            <b>Verify your identity first.</b> You can trade once your account is approved.
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-forest">
            Go to verification <ArrowRight size={14} />
          </span>
        </Link>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Trade card */}
        <Card noPadding>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle px-5 py-4 sm:px-6">
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'buy', label: <><Coins size={14} /> Buy gold</> },
                { value: 'send', label: <><Send size={14} /> Send gold</> },
              ]}
            />
            <span className="text-[12.5px] text-subtle">
              Today's price <b className="num font-semibold text-ink">{rate ? `${pkr(rate)} / g` : '…'}</b>
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {tab === 'buy' ? (
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault()
                  buy.mutate({ pkr_amount: Number(amt) })
                }}
              >
                <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
                  <div className="rounded-2xl border border-line bg-raised p-4">
                    <p className="text-[12px] font-medium text-muted">You pay</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-[18px] font-bold text-subtle">Rs.</span>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={amt}
                        onChange={(e) => setAmt(e.target.value)}
                        required
                        aria-label="Amount to spend in rupees"
                        className="num w-full bg-transparent font-display text-[30px] font-bold text-ink outline-none"
                      />
                    </div>
                    <p className="text-[11.5px] text-subtle">No buying fee</p>
                  </div>
                  <div className="hidden items-center justify-center md:flex">
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-paper text-forest">
                      <ArrowRight size={16} />
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[var(--gp-accent-gold-border)] bg-gold-soft p-4">
                    <p className="text-[12px] font-medium text-[var(--gp-accent-gold-ink)]">You get (24K gold)</p>
                    <p className="num mt-1 font-display text-[30px] font-bold text-ink">
                      {outGrams > 0 ? outGrams.toFixed(4) : '0.0000'}
                      <span className="ml-1.5 text-[16px] font-semibold text-gold-deep">g</span>
                    </p>
                    <p className="text-[11.5px] text-[var(--gp-accent-gold-ink)]">≈ {(outGrams / 11.664).toFixed(3)} tola</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmt(String(val))}
                      className={clsx(
                        'h-8 cursor-pointer rounded-full border px-3 text-[12px] font-semibold transition-colors',
                        Number(amt) === val ? 'border-forest bg-forest text-white' : 'border-line bg-paper text-muted hover:border-line-strong hover:text-ink',
                      )}
                    >
                      {pkr(val)}
                    </button>
                  ))}
                </div>

                <Button variant="success" size="2xl" loading={buy.isPending} disabled={!kycApproved || outGrams <= 0}>
                  <Coins size={16} />
                  {buy.isPending ? 'Buying…' : `Buy ${outGrams > 0 ? grams(outGrams) : 'gold'} for ${pkr(Number(amt) || 0)}`}
                </Button>
                <Result m={buy} successTitle="Done — gold added to your account" />
              </form>
            ) : (
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault()
                  xfer.mutate({ recipient_email: to, grams: Number(g) }, { onSuccess: () => setG('') })
                }}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Recipient's email"
                    type="email"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="name@example.com"
                    help="They must have a verified Amanat account."
                    required
                  />
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-medium text-body">Amount (grams)</span>
                      <button type="button" onClick={() => setG(String(balance))} className="cursor-pointer text-[12px] font-semibold text-forest hover:underline">
                        Max {grams(balance)}
                      </button>
                    </div>
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      value={g}
                      onChange={(e) => setG(e.target.value)}
                      placeholder="0.5000"
                      required
                      aria-label="Grams to send"
                      className={clsx(
                        'num h-[42px] w-full rounded-[10px] border bg-paper px-3.5 text-[13.5px] text-ink',
                        overSend ? 'border-bad' : 'border-line-strong',
                      )}
                    />
                    <span className={clsx('text-[11.5px]', overSend ? 'font-semibold text-bad' : 'text-muted')}>
                      {overSend ? 'More than your balance' : `Worth about ${pkr(sendPkrVal)}`}
                    </span>
                  </div>
                </div>

                <Button variant="primary" size="2xl" loading={xfer.isPending} disabled={!kycApproved || overSend}>
                  <Send size={15} />
                  {xfer.isPending ? 'Sending…' : Number(g) > 0 ? `Send ${grams(Number(g))}` : 'Send gold'}
                </Button>
                <Result m={xfer} successTitle="Gold sent" />
              </form>
            )}
          </div>
        </Card>

        {/* Side column */}
        <div className="space-y-5">
          <div className="gp-hero-tile gp-hero-glow rounded-2xl p-5">
            <p className="text-[12px] text-[var(--gp-brand-on-dark)]">Your balance</p>
            <p className="num mt-1 font-display text-[28px] font-bold leading-tight text-white">{grams(balance)}</p>
            <p className="text-[12.5px] text-[var(--gp-brand-on-dark)]">Worth {pkr(value)}</p>
            <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[12.5px]">
              <div className="flex items-center justify-between">
                <dt className="text-white/55">Identity</dt>
                <dd>
                  {kycApproved ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                      <BadgeCheck size={14} /> Verified
                    </span>
                  ) : (
                    <Tag v={kyc || 'NOT_SUBMITTED'} />
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/55">Unit</dt>
                <dd className="text-white">1 IGLD = 1 gram</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/55">Backing</dt>
                <dd className="text-gold-bright">100% physical 24K gold</dd>
              </div>
            </dl>
          </div>

          <Card>
            <ul className="space-y-3.5 text-[12.5px] text-muted">
              <li className="flex gap-3">
                <ShieldCheck size={17} className="mt-0.5 shrink-0 text-ok" />
                <span>
                  <b className="font-semibold text-ink">Verified users only.</b> Gold can only be sent to people who passed identity checks.
                </span>
              </li>
              <li className="flex gap-3">
                <Zap size={17} className="mt-0.5 shrink-0 text-gold-deep" />
                <span>
                  <b className="font-semibold text-ink">Instant and recorded.</b> Every trade settles immediately with a receipt you can open.
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

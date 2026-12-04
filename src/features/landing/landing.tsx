import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  Coins,
  FileCheck2,
  IdCard,
  Landmark,
  Loader2,
  Lock,
  Scale,
  Send,
  ShieldCheck,
  TrendingUp,
  Users,
  Vault,
  Wallet,
} from 'lucide-react'
import clsx from 'clsx'
import { useAuth } from '../../store/auth-store'
import { LIVE_GOLD, useLogin } from '../../queries'
import { api } from '../../lib/api'
import { BrandMark, UrduTagline } from '../../components/ui'
import { grams, n, pkr } from '../../lib/formatters'

type LiveQuote = {
  pkr_per_gram: string
  pkr_per_tola: string
  pkr_per_ounce: string
  xau_usd: string | null
  usd_pkr: string | null
  provider: string
  market_time: string | null
  fetched_at: string
}

const useLiveGold = () =>
  useQuery({
    queryKey: ['public', LIVE_GOLD],
    queryFn: () => api<LiveQuote>(LIVE_GOLD, { auth: false }),
    refetchInterval: 60_000,
    retry: 1,
  })

const STEPS = [
  { icon: IdCard, title: 'Verify your identity', desc: 'Add your CNIC and a bank account. Our compliance team approves you, usually the same day.' },
  { icon: Coins, title: 'Buy gold in rupees', desc: 'Start from Rs. 1,000. You get the exact grams at the live market price, with no buying fee.' },
  { icon: Wallet, title: 'Hold, send or cash out', desc: 'Watch its value move with the gold price, send grams to family, or sell back to your bank anytime.' },
]

const TRUST = [
  {
    icon: Vault,
    title: 'Real gold in a real vault',
    desc: 'Every gram you own is part of a serialised 24K bar held by an audited custodian.',
    tech: 'GoldVaultRegistry',
  },
  {
    icon: FileCheck2,
    title: 'Checked by two people',
    desc: 'Bars are registered by one officer and independently verified by another before any token exists.',
    tech: 'Maker–checker control',
  },
  {
    icon: Blocks,
    title: 'Recorded on a blockchain',
    desc: 'Tokens can never exceed the gold in the vault — the rule is enforced in code, and every action has a public receipt.',
    tech: 'InstitutionalGoldToken · 1 IGLD = 1 g',
  },
  {
    icon: Scale,
    title: 'Shariah compliant',
    desc: 'No interest, real ownership, and inheritance distributed to heirs according to Faraid shares.',
    tech: 'ShariahSuccessionExecutor',
  },
]

const ROLES = [
  { role: 'Investor', email: 'investor1@goldpas.pk', icon: Wallet, desc: 'Buy, send and cash out gold' },
  { role: 'Vault Maker', email: 'maker@goldpas.pk', icon: Vault, desc: 'Register incoming gold bars' },
  { role: 'Compliance', email: 'checker@goldpas.pk', icon: ShieldCheck, desc: 'Approve investors and bars' },
  { role: 'Treasury', email: 'treasury@goldpas.pk', icon: Landmark, desc: 'Pricing, minting and payouts' },
  { role: 'Shariah Officer', email: 'shariah@goldpas.pk', icon: Scale, desc: 'Estates and inheritance' },
]

const fmtTime = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
const DEMO_PASSWORD = (import.meta.env.VITE_DEMO_PASSWORD as string) || ''

export function LandingPage() {
  const { token, login: saveSession } = useAuth()
  const loginMut = useLogin()
  const nav = useNavigate()
  const liveQ = useLiveGold()
  const live = liveQ.data
  const rate = n(live?.pkr_per_gram)

  const [spend, setSpend] = useState(50000)
  const [invest, setInvest] = useState(250000)
  const [move, setMove] = useState(10)

  const sim = useMemo(() => {
    const r = rate || 1
    const g = invest / r
    const gross = g * r * (1 + move / 100)
    const fee = gross > 100 ? Math.max(gross * 0.005, 100) : 0
    const net = gross - fee
    return { g, net, profit: net - invest }
  }, [invest, move, rate])

  const [demoEmail, setDemoEmail] = useState<string | null>(null)
  const launchDemo = (email: string) => {
    setDemoEmail(email)
    loginMut.mutate(
      { email, password: DEMO_PASSWORD },
      {
        onSuccess: (res) => {
          saveSession(res.access_token, res.user)
          nav({ to: '/app' } as any)
        },
        onSettled: () => setDemoEmail(null),
      },
    )
  }

  const primaryCta = token ? { to: '/app', label: 'Go to your dashboard' } : { to: '/login', label: 'Start investing' }

  return (
    <div className="min-h-screen bg-ivory text-body">
      {/* NAV */}
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <BrandMark onDark />
            <span className="font-display text-[18px] font-bold tracking-tight text-white">Amanat</span>
            <span lang="ur" dir="rtl" className="font-urdu text-[15px] text-gold-bright">امانت</span>
          </Link>
          <nav className="hidden items-center gap-8 text-[13.5px] text-white/70 md:flex">
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#trust" className="hover:text-white">Why it's safe</a>
            <a href="#returns" className="hover:text-white">Returns</a>
            {DEMO && <a href="#demo" className="hover:text-white">Demo</a>}
            <Link to="/explorer" className="hover:text-white">Explorer</Link>
          </nav>
          <div className="flex items-center gap-2">
            {!token && (
              <Link to="/login" className="hidden h-10 items-center rounded-xl px-4 text-[13.5px] font-semibold text-white/85 hover:text-white sm:inline-flex">
                Sign in
              </Link>
            )}
            <Link
              to={primaryCta.to}
              className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold text-[#2E2104] shadow-[0_8px_20px_-10px_rgba(201,151,43,0.9)] hover:brightness-105"
              style={{ background: 'var(--gp-gradient-gold)' }}
            >
              {token ? 'Dashboard' : 'Open account'} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="gp-hero-tile !rounded-none !border-0 pb-20 pt-[120px] !shadow-none sm:pb-28 sm:pt-[148px]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[12px] text-white/75">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Priced live from the world gold market
            </span>
            <h1 className="mt-6 font-display text-[42px] font-bold leading-[1.05] tracking-tight text-white sm:text-[58px]">
              Own real gold,
              <br />
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'var(--gp-gradient-gold)' }}>
                one gram at a time.
              </span>
            </h1>
            <UrduTagline className="mt-4 block text-[24px] text-white/85 sm:text-[28px]" />
            <p className="mt-6 max-w-[520px] text-[16px] leading-relaxed text-[var(--gp-brand-on-dark)]">
              Amanat is a digital account for physical 24K gold. Buy from Rs. 1,000, store it in an audited vault, and cash out to
              your bank whenever you like.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={primaryCta.to}
                className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-[14.5px] font-semibold text-[#2E2104] shadow-[0_10px_24px_-10px_rgba(201,151,43,0.9)] hover:brightness-105"
                style={{ background: 'var(--gp-gradient-gold)' }}
              >
                {primaryCta.label} <ArrowRight size={16} />
              </Link>
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-xl border border-white/15 bg-white/5 px-6 text-[14.5px] font-semibold text-white hover:bg-white/10"
              >
                How it works
              </a>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-white/70">
              {['100% backed by vaulted gold', 'No interest (riba)', 'Cash out to any bank'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <BadgeCheck size={16} className="text-gold-bright" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Live price card */}
          <div className="relative">
            <div aria-hidden="true" className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(226,181,76,0.22),transparent)] blur-2xl" />
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:p-7">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-medium text-[var(--gp-brand-on-dark)]">24K gold price today</p>
              <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">LIVE</span>
            </div>
            <p className="num mt-2 font-display text-[44px] font-bold leading-none tracking-tight text-white">
              {liveQ.isLoading ? <Loader2 className="animate-spin text-white/60" size={34} /> : live ? pkr(rate) : '—'}
            </p>
            <p className="mt-1.5 text-[13px] text-white/60">per gram</p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                ['1 tola', live ? pkr(live.pkr_per_tola) : '—'],
                ['10 grams', live ? pkr(rate * 10) : '—'],
                ['Gold (USD/oz)', live?.xau_usd ? `$${n(live.xau_usd).toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—'],
                ['USD → PKR', live?.usd_pkr ? n(live.usd_pkr).toFixed(2) : '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <p className="text-[11.5px] text-white/50">{k}</p>
                  <p className="num mt-0.5 font-display text-[16px] font-bold text-white">{v}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-white p-4">
              <label className="text-[12px] font-medium text-muted" htmlFor="spend">
                If you invest
              </label>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-display text-[15px] font-bold text-subtle">Rs.</span>
                <input
                  id="spend"
                  type="number"
                  min={1000}
                  step={1000}
                  value={spend}
                  onChange={(e) => setSpend(Math.max(0, Number(e.target.value)))}
                  className="num w-full bg-transparent font-display text-[22px] font-bold text-ink outline-none"
                />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-3">
                <span className="text-[12.5px] text-muted">You get</span>
                <span className="num font-display text-[20px] font-bold text-gold-deep">{rate ? grams(spend / rate) : '—'}</span>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-white/40">
              {liveQ.isError
                ? 'Live price is temporarily unavailable.'
                : live
                  ? `Updated ${fmtTime(live.market_time ?? live.fetched_at)} · international spot converted to PKR`
                  : 'Fetching market price…'}
            </p>
            </div>
          </div>
        </div>
      </section>

      {/* FACTS STRIP */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 divide-line px-5 sm:px-8 md:grid-cols-4 md:divide-x">
          {[
            ['1 token = 1 gram', 'of 24K vaulted gold'],
            ['Rs. 1,000', 'minimum to start'],
            ['0%', 'interest, ever'],
            ['24/7', 'send gold to anyone verified'],
          ].map(([a, b]) => (
            <div key={a} className="px-2 py-7 text-center md:px-6">
              <p className="font-display text-[22px] font-bold text-ink">{a}</p>
              <p className="mt-0.5 text-[13px] text-subtle">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="mx-auto max-w-[1200px] scroll-mt-10 px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="gp-eyebrow !text-gold-deep">How it works</p>
          <h2 className="mt-2 font-display text-[32px] font-bold tracking-tight text-ink sm:text-[38px]">Start owning gold in three steps</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, desc }, i) => (
            <div key={title} className="flex h-full flex-col rounded-2xl border border-line bg-paper p-7 shadow-[var(--gp-shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--gp-brand-tint)] text-forest">
                  <Icon size={22} />
                </span>
                <span className="rounded-full bg-gold-soft px-2.5 py-1 text-[11.5px] font-semibold text-[var(--gp-accent-gold-ink)] ring-1 ring-[var(--gp-accent-gold-border)]">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mt-6 font-display text-[18px] font-bold text-ink">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TRUST */}
      <section id="trust" className="scroll-mt-10 border-y border-line bg-raised py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1200px] items-start gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="lg:sticky lg:top-10 lg:pt-2">
            <p className="gp-eyebrow !text-gold-deep">Why it's safe</p>
            <h2 className="mt-2 font-display text-[32px] font-bold tracking-tight text-ink sm:text-[38px]">
              Every token is backed by gold you can point to.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              <span lang="ur" dir="rtl" className="font-urdu text-[17px] text-gold-deep">امانت</span> means something held in trust — and that is the promise. Digital gold only works if the gold is really there. Amanat ties each token to a specific, verified bar — and makes it
              impossible to create more tokens than the vault holds.
            </p>
            <Link to="/explorer" className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-forest hover:text-brand-blue">
              Explore the public ledger <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {TRUST.map(({ icon: Icon, title, desc, tech }) => (
              <div key={title} className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6 shadow-[var(--gp-shadow-card)] transition-shadow hover:shadow-[var(--gp-shadow-hover)]">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--gp-brand-tint)] text-forest">
                  <Icon size={20} />
                </span>
                <h3 className="mt-5 font-display text-[16.5px] font-bold text-ink">{title}</h3>
                <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-muted">{desc}</p>
                <p className="mt-5 self-start rounded-md bg-raised px-2 py-1 font-mono text-[10.5px] text-subtle ring-1 ring-line">{tech}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RETURNS */}
      <section id="returns" className="mx-auto max-w-[1200px] scroll-mt-10 px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="gp-eyebrow !text-gold-deep">Returns</p>
            <h2 className="mt-2 font-display text-[32px] font-bold tracking-tight text-ink sm:text-[38px]">See what your gold could be worth</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Your returns come only from the gold price — no interest, no hidden spreads. Try a scenario using today's live price.
            </p>
            <div className="mt-8 space-y-8 rounded-2xl border border-line bg-paper p-6 shadow-[var(--gp-shadow-card)]">
              <div>
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-body">Amount you invest</span>
                  <b className="num font-display text-ink">{pkr(invest)}</b>
                </div>
                <input type="range" min={10000} max={2000000} step={10000} value={invest} onChange={(e) => setInvest(Number(e.target.value))} className="gp-range mt-4" style={{ ['--p' as any]: `${((invest - 10000) / (2000000 - 10000)) * 100}%` }} aria-label="Amount you invest" />
              </div>
              <div>
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-body">If gold price changes by</span>
                  <b className={clsx('num font-display', move >= 0 ? 'text-ok' : 'text-bad')}>
                    {move >= 0 ? '+' : ''}
                    {move}%
                  </b>
                </div>
                <input type="range" min={-20} max={40} step={1} value={move} onChange={(e) => setMove(Number(e.target.value))} className="gp-range mt-4" style={{ ['--p' as any]: `${((move + 20) / 60) * 100}%` }} aria-label="Gold price change" />
                <div className="mt-2 flex justify-between text-[11px] text-subtle">
                  <span>−20%</span>
                  <span>0%</span>
                  <span>+40%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="gp-hero-tile gp-hero-glow rounded-3xl p-7 sm:p-8">
            <p className="text-[12.5px] text-[var(--gp-brand-on-dark)]">You would receive after cash-out</p>
            <p className="num mt-2 font-display text-[42px] font-bold leading-none tracking-tight text-white">{rate ? pkr(sim.net) : '—'}</p>
            <p className={clsx('mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold', sim.profit >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/15 text-red-300')}>
              <TrendingUp size={14} />
              {sim.profit >= 0 ? '+' : ''}
              {pkr(sim.profit)}
            </p>
            <dl className="mt-8 space-y-3 border-t border-white/10 pt-6 text-[13.5px]">
              <div className="flex justify-between">
                <dt className="text-white/60">Gold you'd own</dt>
                <dd className="num font-semibold text-gold-bright">{rate ? grams(sim.g) : '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-white/60">Today's price</dt>
                <dd className="num font-semibold text-white">{rate ? `${pkr(rate)} / g` : '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-white/60">Cash-out fee</dt>
                <dd className="text-white">0.5% (min Rs. 100)</dd>
              </div>
            </dl>
            <p className="mt-6 text-[11px] text-white/40">Illustration only. Gold prices can go down as well as up.</p>
          </div>
        </div>
      </section>

      {/* DEMO */}
      {DEMO && <section id="demo" className="scroll-mt-10 border-y border-line bg-raised py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="gp-eyebrow !text-gold-deep">Try the platform</p>
              <h2 className="mt-2 font-display text-[32px] font-bold tracking-tight text-ink sm:text-[38px]">One platform, five desks</h2>
              <p className="mt-3 text-[15px] text-muted">Open a demo account for any role and see the workspace built for that job.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-raised px-3 py-1.5 text-[12px] text-subtle ring-1 ring-line">
              <Users size={14} /> Demo data only
            </span>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ROLES.map(({ role, email, icon: Icon, desc }) => (
              <button
                key={email}
                type="button"
                onClick={() => launchDemo(email)}
                disabled={loginMut.isPending}
                className="group flex h-full cursor-pointer flex-col items-start rounded-2xl border border-line bg-paper p-5 text-left shadow-[var(--gp-shadow-card)] transition-all hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-[var(--gp-shadow-hover)] disabled:cursor-wait"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--gp-brand-tint)] text-forest">
                  <Icon size={19} />
                </span>
                <p className="mt-4 font-display text-[15.5px] font-bold text-ink">{role}</p>
                <p className="mt-1 flex-1 text-[12.5px] text-muted">{desc}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-forest">
                  {demoEmail === email ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Opening…
                    </>
                  ) : (
                    <>
                      Open demo <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
          {loginMut.isError && (
            <p role="alert" className="mt-4 text-[13px] text-bad">
              {(loginMut.error as Error).message}
            </p>
          )}
        </div>
      </section>}

      {/* CTA */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8">
        <div className="gp-hero-tile gp-hero-glow flex flex-wrap items-center justify-between gap-6 rounded-3xl px-8 py-10 sm:px-12">
          <div>
            <h2 className="font-display text-[28px] font-bold tracking-tight text-white sm:text-[32px]">Your first gram is one step away.</h2>
            <p className="mt-2 text-[15px] text-[var(--gp-brand-on-dark)]">Open an account, verify once, and start buying at today's price.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={primaryCta.to}
              className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-[14.5px] font-semibold text-[#2E2104] hover:brightness-105"
              style={{ background: 'var(--gp-gradient-gold)' }}
            >
              {primaryCta.label} <ArrowRight size={16} />
            </Link>
            {DEMO && <a href="#demo" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 text-[14.5px] font-semibold text-white hover:bg-white/10">
              <Send size={15} /> Try a demo
            </a>}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-[13px] text-subtle sm:px-8">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span>
              <b className="font-display text-ink">Amanat</b> · Digital gold, held in trust
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#trust" className="hover:text-ink">Security</a>
            <Link to="/explorer" className="hover:text-ink">Public ledger</Link>
            <Link to="/login" className="inline-flex items-center gap-1 hover:text-ink">
              <Lock size={12} /> Sign in
            </Link>
          </div>
          <p className="w-full text-[11.5px] text-[var(--gp-ink-faint)]">
            Final-year project prototype using synthetic data. Gold prices from public market feeds and may be delayed.
          </p>
        </div>
      </footer>
    </div>
  )
}

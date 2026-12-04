import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Coins, IdCard, Landmark, Lock, Mail, Scale, ShieldCheck, Vault, Wallet } from 'lucide-react'
import clsx from 'clsx'
import { useLogin } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { BrandMark, Button, UrduTagline } from '../../components/ui'

const DEMO_ACCOUNTS = [
  { role: 'Investor', email: 'investor1@goldpas.pk', icon: Wallet, desc: 'Buy, send & cash out gold' },
  { role: 'Investor 2', email: 'investor2@goldpas.pk', icon: Wallet, desc: 'Counterparty account' },
  { role: 'Vault Maker', email: 'maker@goldpas.pk', icon: Vault, desc: 'Register gold bars' },
  { role: 'Compliance', email: 'checker@goldpas.pk', icon: IdCard, desc: 'Approve KYC & bars' },
  { role: 'Treasury', email: 'treasury@goldpas.pk', icon: Landmark, desc: 'Rates, minting, payouts' },
  { role: 'Shariah', email: 'shariah@goldpas.pk', icon: Scale, desc: 'Estates & Faraid' },
]

const POINTS = [
  { icon: ShieldCheck, title: 'Fully backed', desc: 'Every token equals one gram of audited 24K gold in the vault.' },
  { icon: Coins, title: 'Start small', desc: 'Buy fractions of a gram in PKR and cash out to any bank.' },
  { icon: Scale, title: 'Shariah compliant', desc: 'No interest. Inheritance handled by Faraid rules.' },
]

const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
const DEMO_PASSWORD = (import.meta.env.VITE_DEMO_PASSWORD as string) || ''

export function LoginScreen() {
  const [email, setEmail] = useState(DEMO ? DEMO_ACCOUNTS[0].email : '')
  const [password, setPassword] = useState(DEMO ? DEMO_PASSWORD : '')
  const login = useLogin()
  const setSession = useAuth((s) => s.login)
  const nav = useNavigate()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    login.mutate(
      { email, password },
      {
        onSuccess: (r) => {
          setSession(r.access_token, r.user)
          nav({ to: '/app' } as any)
        },
      },
    )
  }

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <div className="gp-hero-tile gp-hero-glow relative hidden flex-col justify-between p-12 lg:flex xl:p-16">
        <Link to="/" className="flex items-center gap-3">
          <BrandMark onDark />
          <span className="font-display text-xl font-bold tracking-tight text-white">Amanat</span>
          <span lang="ur" dir="rtl" className="font-urdu text-[17px] text-gold-bright">امانت</span>
        </Link>

        <div className="max-w-lg">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-bright">Vaulted gold banking</p>
          <h1 className="mt-4 font-display text-[44px] font-bold leading-[1.08] tracking-tight text-white">
            Own real gold, <br />
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'var(--gp-gradient-gold)' }}>
              one gram at a time.
            </span>
          </h1>
          <UrduTagline className="mt-4 block text-[24px] text-white/85" />
          <p className="mt-5 text-[15px] leading-relaxed text-[var(--gp-brand-on-dark)]">
            A digital account for physical 24K gold — stored in an audited vault, recorded on a permissioned blockchain.
          </p>

          <ul className="mt-10 space-y-5">
            {POINTS.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-gold-bright ring-1 ring-white/10">
                  <Icon size={18} />
                </span>
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="text-[13px] text-[var(--gp-brand-on-dark)]">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/40">Amanat — digital gold, held in trust · Academic prototype, synthetic data only</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <Link to="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandMark />
            <span className="font-display text-lg font-bold text-ink">Amanat</span>
          </Link>

          <h2 className="font-display text-[28px] font-bold tracking-tight text-ink">Welcome back</h2>
          <p className="mt-1.5 text-[14px] text-muted">Sign in to your Amanat account.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="grid gap-1.5">
              <span className="text-[12.5px] font-medium text-body">Email</span>
              <span className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="h-12 w-full rounded-xl border border-line-strong bg-paper pl-10 pr-3.5 text-[14px] text-ink transition-colors placeholder:text-[var(--gp-ink-faint)] hover:border-[var(--gp-border-strong)]"
                />
              </span>
            </label>
            <label className="grid gap-1.5">
              <span className="text-[12.5px] font-medium text-body">Password</span>
              <span className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 w-full rounded-xl border border-line-strong bg-paper pl-10 pr-3.5 text-[14px] text-ink transition-colors hover:border-[var(--gp-border-strong)]"
                />
              </span>
            </label>

            {login.isError && (
              <div role="alert" className="rounded-xl border border-bad/25 bg-[var(--gp-danger-tint)] px-4 py-3 text-[13px] text-[var(--gp-danger-ink)]">
                {(login.error as Error).message}
              </div>
            )}

            <Button size="2xl" loading={login.isPending} className="!h-12">
              {login.isPending ? 'Signing in…' : 'Sign in'}
              {!login.isPending && <ArrowRight size={16} />}
            </Button>
          </form>

          {DEMO && <div className="mt-10">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-[11.5px] font-medium text-subtle">Demo accounts</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map(({ role, email: e, icon: Icon, desc }) => {
                const selected = email === e
                return (
                  <button
                    key={e}
                    type="button"
                    title={`${e} — ${desc}`}
                    onClick={() => {
                      setEmail(e)
                      setPassword(DEMO_PASSWORD)
                    }}
                    className={clsx(
                      'flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all',
                      selected
                        ? 'border-forest bg-[var(--gp-brand-tint-alt)] ring-1 ring-forest'
                        : 'border-line bg-paper hover:border-line-strong hover:shadow-[var(--gp-shadow-card)]',
                    )}
                  >
                    <Icon size={16} className={selected ? 'text-forest' : 'text-subtle'} />
                    <span className="text-[12.5px] font-semibold text-ink">{role}</span>
                    <span className="line-clamp-1 text-[11px] text-subtle">{desc}</span>
                  </button>
                )
              })}
            </div>
          </div>}
        </div>
      </div>
    </div>
  )
}

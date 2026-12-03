import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useLogin } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Button, Card } from '../../components/ui'

const DEMO = [['Vault Maker', 'maker@goldpas.pk'], ['Checker', 'checker@goldpas.pk'], ['Treasury', 'treasury@goldpas.pk'], ['Shariah', 'shariah@goldpas.pk'], ['Investor 1', 'investor1@goldpas.pk'], ['Investor 2', 'investor2@goldpas.pk']]

export function LoginScreen() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('password123')
  const login = useLogin(); const setSession = useAuth((s) => s.login); const nav = useNavigate()
  const submit = (e: React.FormEvent) => { e.preventDefault(); login.mutate({ email, password }, { onSuccess: (r) => { setSession(r.access_token, r.user); nav({ to: '/app' } as any) } }) }
  const field = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm'
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <span className="font-display text-2xl text-gold">GoldPAS</span>
        <div><h1 className="font-display text-5xl leading-tight">Every token,<br />a gram in the vault.</h1>
          <p className="mt-4 max-w-sm text-white/60">Maker-checker verified custody, 1:1 IGLD issuance, and Shariah-aware succession on a permissioned ledger.</p></div>
        <p className="text-xs text-white/40">Prototype · synthetic data only</p>
      </div>
      <div className="flex items-center justify-center p-6"><Card className="w-full max-w-md p-8">
        <h2 className="font-display text-2xl text-ink">Sign in</h2>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm">Email<input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="block text-sm">Password<input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {login.isError && <p role="alert" className="rounded-lg bg-bad/10 p-3 text-sm text-bad">{(login.error as Error).message}</p>}
          <Button className="w-full" disabled={login.isPending}>{login.isPending ? 'Signing in…' : 'Sign in'}</Button>
        </form>
        <p className="mt-6 text-xs uppercase tracking-wider text-muted">Demo accounts (password123)</p>
        <div className="mt-2 flex flex-wrap gap-2">{DEMO.map(([l, e]) => <button key={e} type="button" onClick={() => setEmail(e)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-gold">{l}</button>)}</div>
      </Card></div>
    </div>)
}

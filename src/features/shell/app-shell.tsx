import { useEffect } from 'react'
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogOut } from 'lucide-react'
import clsx from 'clsx'
import { useAuth } from '../../store/auth-store'
import { NAV, ROLE_LABEL } from '../../config/nav'

export function AppShell() {
  const { user, token, logout } = useAuth(); const nav = useNavigate()
  const path = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => { if (!token) nav({ to: '/login' }) }, [token, nav])  // expired JWT -> back to login
  const items = NAV.filter((n) => user && n.roles.includes(user.role))
  return (
    <div className="flex h-full">
      <aside className="flex w-64 shrink-0 flex-col bg-ink p-4 text-white">
        <span className="px-2 py-3 font-display text-2xl text-gold">GoldPAS</span>
        <nav className="mt-4 flex-1 space-y-1">{items.map(({ to, label, icon: I }) => (
          <Link key={to} to={to} className={clsx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm', path.replace(/\/$/, '') === to ? 'bg-forest text-gold-soft' : 'text-white/70 hover:bg-forest/60')}><I size={17} /> {label}</Link>))}</nav>
        <div className="border-t border-white/10 pt-4"><p className="truncate px-2 text-sm">{user?.name}</p><p className="px-2 text-xs text-gold-soft">{user && ROLE_LABEL[user.role]}</p>
          <button onClick={() => { logout(); nav({ to: '/login' }) }} className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-white/60 hover:text-white"><LogOut size={15} /> Sign out</button></div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto p-6 lg:p-8"><Outlet /></main>
    </div>)
}

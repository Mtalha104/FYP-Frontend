import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { Blocks, ChevronRight, ExternalLink, Menu, PanelLeftClose, PanelLeftOpen, Power, X } from 'lucide-react'
import clsx from 'clsx'
import { useAuth, type Role } from '../../store/auth-store'
import { ROLE_LABEL, ROLE_NAV_SEQUENCE, ROLE_PORTAL_TITLE } from '../../config/nav'
import { BLOCKCHAIN_SUMMARY, KPIS, useGet } from '../../queries'
import { BrandMark, UrduTagline } from '../../components/ui'
import { AmanatLogoOutline } from '../../components/logo'
import { blockFmt, pkr } from '../../lib/formatters'
import type { BlockchainSummary } from '../../types/blockchain'
import { LiveChainDock } from '../blockchain/live-chain-dock'

const initials = (name?: string) =>
  (name ?? '?')
    .replace(/\(.*\)/, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

const cleanName = (name?: string) => (name ?? '').replace(/\s*\(.*\)\s*/, '').trim()

export function AppShell() {
  const { user, token, logout } = useAuth()
  const nav = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('goldpas-sidebar-collapsed') === '1'
    } catch {
      return false
    }
  })
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem('goldpas-sidebar-collapsed', c ? '0' : '1')
      } catch {
        /* storage unavailable */
      }
      return !c
    })
  const path = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    if (!token) nav({ to: '/login' })
  }, [token, nav])

  useEffect(() => {
    setMobileOpen(false)
  }, [path])

  const role = user?.role
  const kpisQ = useGet(KPIS, Boolean(token), 60_000)
  const chainQ = useGet<BlockchainSummary>(BLOCKCHAIN_SUMMARY, Boolean(token))
  const barsQ = useGet('/api/custody/bars', Boolean(token && role === 'CHECKER'))
  const kycQ = useGet('/api/iam/users?kyc_status=PENDING', Boolean(token && role === 'CHECKER'))
  const settleQ = useGet('/api/settlement/redemptions', Boolean(token && role === 'TREASURY'))

  const badgeCounts: Record<string, number> = {
    pendingBars: Array.isArray(barsQ.data)
      ? barsQ.data.filter((b: any) => b.status === 'PENDING_VERIFICATION').length
      : 0,
    pendingKyc: Array.isArray(kycQ.data) ? kycQ.data.length : 0,
    pendingSettlements: Array.isArray(settleQ.data)
      ? settleQ.data.filter((r: any) => r.status === 'BURNED_ON_CHAIN').length
      : 0,
  }

  const sequence = role ? ROLE_NAV_SEQUENCE[role] : []
  const cleanPath = path.replace(/\/$/, '') || '/app'
  const isExplorer = cleanPath === '/app/blockchain'
  const current = isExplorer
    ? { label: 'Blockchain Explorer' }
    : sequence.find((s) => s.to === cleanPath) ?? { label: 'Workspace' }
  const connected = Boolean(chainQ.data?.chain_connected)

  const signOut = () => {
    logout()
    nav({ to: '/login' })
  }

  const toggleBtn = (
    <button
      type="button"
      onClick={toggleCollapsed}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!collapsed}
      className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-white/55 transition-colors hover:bg-white/10 hover:text-white"
    >
      {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
    </button>
  )

  const renderSidebar = (compact: boolean, desktop = true) => {
    const itemCls = (active: boolean) =>
      clsx(
        'group relative flex items-center rounded-xl text-[13.5px] transition-colors',
        compact ? 'h-11 justify-center' : 'gap-3 px-3 py-2.5',
        active ? 'bg-white/[0.09] font-semibold text-white ring-1 ring-inset ring-white/10' : 'text-white/70 hover:bg-white/5 hover:text-white',
      )
    const activeBar = (
      <span className={clsx('absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gold-bright', compact ? 'left-1' : 'left-1.5')} />
    )
    const section = (label: string, first = false) =>
      compact ? (
        <div className={clsx('mx-3 mb-2 border-t border-white/10', first ? 'mt-1' : 'mt-4')} />
      ) : (
        <p className={clsx('px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/40', !first && 'mt-6')}>{label}</p>
      )

    return (
      <div className="gp-sidebar flex h-full flex-col text-white">
        <div className={clsx('flex h-[68px] shrink-0 items-center gap-3', compact ? 'justify-center px-2' : 'pl-5 pr-3')}>
          <BrandMark onDark />
          {!compact && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-display text-[16px] font-bold tracking-tight">Amanat</p>
              <p className="truncate text-[11px] text-[var(--gp-brand-on-dark)]">{role ? ROLE_PORTAL_TITLE[role] : ''}</p>
            </div>
          )}
          {desktop && !compact && toggleBtn}
        </div>
        {desktop && compact && <div className="flex justify-center pb-1">{toggleBtn}</div>}

        <nav className={clsx('gp-scroll flex-1 overflow-y-auto pb-4 pt-3', compact ? 'px-2' : 'px-3')} aria-label="Main navigation">
          {section('Workspace', true)}
          <ul className="space-y-0.5">
            {sequence.map((item) => {
              const active = cleanPath === item.to
              const count = item.badgeKey ? badgeCounts[item.badgeKey] ?? 0 : 0
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    title={compact ? item.label : undefined}
                    aria-label={compact ? item.label : undefined}
                    className={itemCls(active)}
                  >
                    {active && activeBar}
                    <Icon size={compact ? 19 : 17} className={clsx('shrink-0', active ? 'text-gold-bright' : 'text-white/55 group-hover:text-white/80')} />
                    {!compact && (
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        <span className={clsx('block truncate text-[11px] font-normal', active ? 'text-white/60' : 'text-white/40')}>
                          {item.shortDesc}
                        </span>
                      </span>
                    )}
                    {count > 0 &&
                      (compact ? (
                        <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-gold-bright ring-2 ring-[#0B2545]" />
                      ) : (
                        <span className="gp-badge-num">{count}</span>
                      ))}
                  </Link>
                </li>
              )
            })}
          </ul>

          {section('Network')}
          <Link
            to="/app/blockchain"
            aria-current={isExplorer ? 'page' : undefined}
            title={compact ? 'Blockchain Explorer' : undefined}
            aria-label={compact ? 'Blockchain Explorer' : undefined}
            className={itemCls(isExplorer)}
          >
            {isExplorer && activeBar}
            <Blocks size={compact ? 19 : 17} className={clsx('shrink-0', isExplorer ? 'text-gold-bright' : 'text-white/55')} />
            {!compact && (
              <>
                <span className="flex-1">Blockchain Explorer</span>
                <span className="num font-mono text-[11px] text-white/45">{chainQ.data ? blockFmt(chainQ.data.latest_block) : ''}</span>
              </>
            )}
          </Link>
        </nav>

        {!compact && (
          <div className="hidden px-3 pb-3 [@media(min-height:800px)]:block">
            <div className="rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-4">
              <UrduTagline className="block text-right text-[17px] text-gold-bright" />
              <p className="mt-1 text-[11.5px] text-white/55">Your gold, our trust</p>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[11.5px]">
                <span className="text-white/50">24K today</span>
                <span className="num font-mono font-semibold text-white">{kpisQ.data ? `${pkr(kpisQ.data.live_pkr_per_gram)}/g` : '…'}</span>
              </div>
            </div>
          </div>
        )}

        <div className={clsx('border-t border-white/10', compact ? 'p-2' : 'p-3')}>
          <div className={clsx('flex items-center rounded-xl bg-white/5', compact ? 'flex-col gap-2 py-2.5' : 'gap-3 p-2.5')}>
            <span
              title={compact ? `${cleanName(user?.name)} · ${role ? ROLE_LABEL[role] : ''}` : undefined}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-bold text-[#2E2104]"
              style={{ background: 'var(--gp-gradient-gold)' }}
            >
              {initials(user?.name)}
            </span>
            {!compact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{cleanName(user?.name)}</p>
                <p className="truncate text-[11px] text-white/50">{role ? ROLE_LABEL[role] : ''}</p>
              </div>
            )}
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-white/60 transition-colors hover:bg-red-500/15 hover:text-red-300"
            >
              <Power size={16} />
            </button>
          </div>
          {!compact && (
            <Link to="/" className="mt-2 flex items-center justify-center gap-1.5 py-1 text-[11px] text-white/40 hover:text-white/70">
              Public website <ExternalLink size={11} />
            </Link>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ivory" style={{ ['--gp-sidebar-w' as any]: collapsed ? '76px' : '264px' }}>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--gp-sidebar-w)] transition-[width] duration-200 lg:block">{renderSidebar(collapsed)}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-forest-deep/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[min(86vw,300px)] shadow-[var(--gp-shadow-popover)]">{renderSidebar(false, false)}</aside>
        </div>
      )}

      {/* Canvas art behind page sections */}
      <div aria-hidden="true" className="gp-canvas-dots" />
      <AmanatLogoOutline className="gp-canvas-logo" />

      <div className="relative z-10 flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-[var(--gp-sidebar-w)]">
        <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md">
          <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-line text-ink hover:bg-raised lg:hidden"
              >
                {mobileOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
                <span className="hidden text-subtle sm:inline">{role ? ROLE_PORTAL_TITLE[role as Role] : 'Amanat'}</span>
                <ChevronRight size={14} className="hidden text-[var(--gp-ink-faint)] sm:inline" />
                <span className="truncate font-semibold text-ink">{current.label}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-[var(--gp-accent-gold-border)] bg-gold-soft py-1 pl-1 pr-3 md:flex">
                <span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-[#2E2104]" style={{ background: 'var(--gp-gradient-gold)' }}>
                  24K
                </span>
                <span className="num font-mono text-[12.5px] font-semibold text-[var(--gp-accent-gold-ink)]">
                  {kpisQ.data ? `${pkr(kpisQ.data.live_pkr_per_gram)} / g` : '…'}
                </span>
              </div>
              <Link
                to="/app/blockchain"
                title={connected ? 'Blockchain connected' : 'Blockchain unreachable'}
                className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-paper px-3 text-[12px] font-medium text-muted hover:border-line-strong"
              >
                <span className="relative flex h-2 w-2">
                  {connected && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok/60" />}
                  <span className={clsx('relative inline-flex h-2 w-2 rounded-full', connected ? 'bg-ok' : 'bg-warn')} />
                </span>
                <span className="hidden sm:inline">{connected ? 'Chain live' : 'Chain offline'}</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="gp-rise mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8 lg:py-8" key={cleanPath}>
          <Outlet />
        </main>

      </div>

      <LiveChainDock />
    </div>
  )
}

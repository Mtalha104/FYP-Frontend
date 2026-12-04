import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../../store/auth-store'
import { BrandMark } from '../../components/ui'
import { AmanatLogoOutline } from '../../components/logo'
import { BlockchainExplorer } from './blockchain'

/** Explorer for visitors — no login needed. Signed-in users see the same page with full details. */
export function PublicExplorerPage() {
  const token = useAuth((s) => s.token)
  return (
    <div className="relative flex min-h-screen flex-col bg-ivory">
      <div aria-hidden="true" className="gp-canvas-dots" />
      <AmanatLogoOutline className="gp-canvas-logo" />
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <BrandMark />
            <span className="font-display text-[17px] font-bold tracking-tight text-ink">Amanat</span>
            <span className="hidden rounded-full bg-[var(--gp-brand-tint)] px-2.5 py-0.5 text-[11.5px] font-semibold text-forest sm:inline">
              Explorer
            </span>
          </Link>
          <nav className="flex items-center gap-2 text-[13.5px]">
            <Link to="/" className="hidden h-9 items-center rounded-lg px-3 font-medium text-muted hover:text-ink sm:inline-flex">
              Home
            </Link>
            <Link
              to={token ? '/app' : '/login'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-forest px-3.5 font-semibold text-white hover:bg-forest-hover"
            >
              {token ? 'Dashboard' : 'Sign in'} <ArrowRight size={14} />
            </Link>
          </nav>
        </div>
      </header>

      <main className="gp-rise relative z-10 mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 sm:px-8">
        <BlockchainExplorer />
      </main>

      <footer className="relative z-10 border-t border-line bg-paper">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-5 py-5 text-[12px] text-subtle sm:px-8">
          <span>Amanat public ledger · every token backed 1:1 by vaulted 24K gold</span>
          <span>{token ? 'Signed in — showing full details' : 'Public view — personal details are hidden'}</span>
        </div>
      </footer>
    </div>
  )
}

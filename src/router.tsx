import { createRootRoute, createRoute, createRouter, Outlet, redirect } from '@tanstack/react-router'
import { useAuth } from './store/auth-store'
import { registerTxInspector } from './lib/navigation'
import { LandingPage } from './features/landing/landing'
import { LoginScreen } from './features/auth/login'
import { AppShell } from './features/shell/app-shell'
import { Overview } from './features/overview/overview'
import { BlockchainExplorer } from './features/blockchain/blockchain'
import { PublicExplorerPage } from './features/blockchain/public-explorer'
import { NewBar, CheckerQueue, VaultInventory } from './features/vault/vault'
import { MyKyc, KycQueue } from './features/kyc/kyc'
import { Issuance, SpotOracle } from './features/tokenization/issuance'
import { Portfolio } from './features/portfolio/portfolio'
import { TradeDesk } from './features/portfolio/trade'
import { Settlement } from './features/settlement/settlement'
import { Succession } from './features/succession/succession'
import { Audit } from './features/audit/audit'
import { Reconciliation } from './features/reconciliation/reconciliation'

const root = createRootRoute({ component: Outlet })

// Public Landing Page at /
const home = createRoute({
  getParentRoute: () => root,
  path: '/',
  component: LandingPage,
})

const overviewAlias = createRoute({
  getParentRoute: () => root,
  path: '/overview',
  beforeLoad: () => {
    throw redirect({ to: '/app' } as any)
  },
})

const blockchainAlias = createRoute({
  getParentRoute: () => root,
  path: '/blockchain',
  beforeLoad: ({ location }) => {
    throw redirect({ to: '/explorer', search: location.search } as any)
  },
})

const publicExplorer = createRoute({
  getParentRoute: () => root,
  path: '/explorer',
  component: PublicExplorerPage,
})

const login = createRoute({ getParentRoute: () => root, path: '/login', component: LoginScreen })

const app = createRoute({
  getParentRoute: () => root,
  path: '/app',
  component: AppShell,
  beforeLoad: () => {
    if (!useAuth.getState().token) throw redirect({ to: '/login' })
  },
})

const sub = <P extends string>(path: P, component: () => JSX.Element) =>
  createRoute({ getParentRoute: () => app, path, component })

export const router = createRouter({
  routeTree: root.addChildren([
    home,
    overviewAlias,
    blockchainAlias,
    publicExplorer,
    login,
    app.addChildren([
      sub('/', Overview),
      sub('/blockchain', BlockchainExplorer),
      sub('/vault/new-bar', NewBar),
      sub('/vault/inventory', VaultInventory),
      sub('/vault/checker-queue', CheckerQueue),
      sub('/admin/kyc', KycQueue),
      sub('/kyc', MyKyc),
      sub('/tokenization', Issuance),
      sub('/treasury/oracle', SpotOracle),
      sub('/portfolio', Portfolio),
      sub('/trade', TradeDesk),
      sub('/settlement', Settlement),
      sub('/succession', Succession),
      sub('/audit', Audit),
      sub('/reconciliation', Reconciliation),
    ]),
  ]),
})

// Notice: When NOT on /app/blockchain, LiveChainDock intercepts INSPECT_TX_EVENT and opens the
// slide-over receipt drawer right on the current screen! Only navigate if no dock handler is present.
registerTxInspector((txHash) => {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/app') && !window.location.pathname.includes('/app/blockchain')) {
    // Handled in-place by LiveChainDock via INSPECT_TX_EVENT so user never loses screen context
    return
  }
  const signedIn = Boolean(useAuth.getState().token)
  void router.navigate({ to: signedIn ? '/app/blockchain' : '/explorer', search: { tx: txHash } as any })
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

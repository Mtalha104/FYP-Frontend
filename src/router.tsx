import { createRootRoute, createRoute, createRouter, Outlet, redirect } from '@tanstack/react-router'
import { useAuth } from './store/auth-store'
import { LoginScreen } from './features/auth/login'
import { AppShell } from './features/shell/app-shell'
import { Overview } from './features/overview/overview'
import { NewBar, CheckerQueue } from './features/vault/vault'
import { MyKyc, KycQueue } from './features/kyc/kyc'
import { Issuance } from './features/tokenization/issuance'
import { Portfolio } from './features/portfolio/portfolio'
import { Settlement } from './features/settlement/settlement'
import { Succession } from './features/succession/succession'
import { Audit } from './features/audit/audit'

const root = createRootRoute({ component: Outlet })
const home = createRoute({ getParentRoute: () => root, path: '/', beforeLoad: () => { throw redirect({ to: '/app' } as any) } })
const login = createRoute({ getParentRoute: () => root, path: '/login', component: LoginScreen })
const app = createRoute({ getParentRoute: () => root, path: '/app', component: AppShell, beforeLoad: () => { if (!useAuth.getState().token) throw redirect({ to: '/login' }) } })
const sub = (path: string, component: () => JSX.Element) => createRoute({ getParentRoute: () => app, path, component })

export const router = createRouter({ routeTree: root.addChildren([home, login, app.addChildren([
  sub('/', Overview), sub('/vault/new-bar', NewBar), sub('/vault/checker-queue', CheckerQueue), sub('/admin/kyc', KycQueue), sub('/kyc', MyKyc),
  sub('/tokenization', Issuance), sub('/portfolio', Portfolio), sub('/settlement', Settlement), sub('/succession', Succession), sub('/audit', Audit)])]) })
declare module '@tanstack/react-router' { interface Register { router: typeof router } }

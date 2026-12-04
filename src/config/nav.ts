import {
  Vault,
  ShieldCheck,
  Coins,
  Wallet,
  Landmark,
  Scale,
  ScrollText,
  LayoutDashboard,
  IdCard,
  Blocks,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../store/auth-store'

export type NavItem = { label: string; to: string; icon: LucideIcon; roles: Role[] }
const EVERY: Role[] = ['MAKER', 'CHECKER', 'TREASURY', 'SHARIAH', 'INVESTOR']

export const NAV: NavItem[] = [
  { label: 'Overview',            to: '/app',                     icon: LayoutDashboard, roles: EVERY },
  { label: 'Blockchain Explorer', to: '/app/blockchain',          icon: Blocks,          roles: EVERY },
  { label: 'Onboard Gold Bar',    to: '/app/vault/new-bar',       icon: Vault,           roles: ['MAKER'] },
  { label: 'Checker Queue',       to: '/app/vault/checker-queue', icon: ShieldCheck,     roles: ['CHECKER'] },
  { label: 'KYC Whitelist',       to: '/app/admin/kyc',           icon: IdCard,          roles: ['CHECKER'] },
  { label: 'My KYC',              to: '/app/kyc',                 icon: IdCard,          roles: ['INVESTOR'] },
  { label: 'Issuance Desk',       to: '/app/tokenization',        icon: Coins,           roles: ['TREASURY'] },
  { label: 'Portfolio',           to: '/app/portfolio',           icon: Wallet,          roles: ['INVESTOR'] },
  { label: 'PKR Settlement',      to: '/app/settlement',          icon: Landmark,        roles: ['TREASURY', 'INVESTOR'] },
  { label: 'Succession',          to: '/app/succession',          icon: Scale,           roles: ['SHARIAH', 'CHECKER'] },
  { label: 'Audit Trail',         to: '/app/audit',               icon: ScrollText,      roles: ['CHECKER', 'TREASURY', 'SHARIAH'] },
]

export const ROLE_LABEL: Record<Role, string> = {
  MAKER: 'Vault Maker',
  CHECKER: 'Compliance Checker',
  TREASURY: 'Treasury Admin',
  SHARIAH: 'Shariah Officer',
  INVESTOR: 'Investor',
}

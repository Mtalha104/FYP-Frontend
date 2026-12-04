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
  Layers,
  TrendingUp,
  ArrowRightLeft,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../store/auth-store'

export type RoleNavStep = {
  step: number
  label: string
  shortDesc: string
  to: string
  icon: LucideIcon
  badgeKey?: 'pendingBars' | 'pendingKyc' | 'pendingSettlements'
}

/**
 * Strictly sequential, role-specific navigation.
 * Each logged-in user sees ONLY their own department's 1 -> 2 -> 3 -> 4 workflow sequence.
 * Landing Page (/) and Blockchain Explorer (/app/blockchain) are globally available in the header.
 */
export const ROLE_NAV_SEQUENCE: Record<Role, RoleNavStep[]> = {
  INVESTOR: [
    {
      step: 1,
      label: 'Home',
      shortDesc: 'Balance & recent activity',
      to: '/app',
      icon: LayoutDashboard,
    },
    {
      step: 2,
      label: 'Identity Verification',
      shortDesc: 'CNIC, bank & wallet',
      to: '/app/kyc',
      icon: IdCard,
    },
    {
      step: 3,
      label: 'Buy & Send Gold',
      shortDesc: 'Buy with PKR or transfer',
      to: '/app/trade',
      icon: ArrowRightLeft,
    },
    {
      step: 4,
      label: 'Portfolio',
      shortDesc: 'Statement & returns',
      to: '/app/portfolio',
      icon: Wallet,
    },
    {
      step: 5,
      label: 'Cash Out to Bank',
      shortDesc: 'Redeem gold to PKR',
      to: '/app/settlement',
      icon: Landmark,
    },
  ],

  MAKER: [
    {
      step: 1,
      label: 'Dashboard',
      shortDesc: 'Intake overview',
      to: '/app',
      icon: LayoutDashboard,
    },
    {
      step: 2,
      label: 'Register Gold Bar',
      shortDesc: 'Onboard bar & assay PDF',
      to: '/app/vault/new-bar',
      icon: Vault,
    },
    {
      step: 3,
      label: 'Bar Registry',
      shortDesc: 'Track verification status',
      to: '/app/vault/inventory',
      icon: Layers,
    },
  ],

  CHECKER: [
    {
      step: 1,
      label: 'Dashboard',
      shortDesc: 'Approvals waiting on you',
      to: '/app',
      icon: LayoutDashboard,
    },
    {
      step: 2,
      label: 'KYC Approvals',
      shortDesc: 'Approve new investors',
      to: '/app/admin/kyc',
      icon: IdCard,
      badgeKey: 'pendingKyc',
    },
    {
      step: 3,
      label: 'Bar Verification',
      shortDesc: 'Dual-control bullion audit',
      to: '/app/vault/checker-queue',
      icon: ShieldCheck,
      badgeKey: 'pendingBars',
    },
    {
      step: 4,
      label: 'Inheritance Cases',
      shortDesc: 'Review heirs & shares',
      to: '/app/succession',
      icon: Scale,
    },
    {
      step: 5,
      label: 'Audit Log',
      shortDesc: 'Full compliance ledger',
      to: '/app/audit',
      icon: ScrollText,
    },
  ],

  TREASURY: [
    {
      step: 1,
      label: 'Dashboard',
      shortDesc: 'Reserves & liquidity',
      to: '/app',
      icon: LayoutDashboard,
    },
    {
      step: 2,
      label: 'Gold Rate',
      shortDesc: 'Set daily 24K PKR/g rate',
      to: '/app/treasury/oracle',
      icon: TrendingUp,
    },
    {
      step: 3,
      label: 'Mint IGLD',
      shortDesc: 'Issue tokens against bars',
      to: '/app/tokenization',
      icon: Coins,
    },
    {
      step: 4,
      label: 'Bank Settlements',
      shortDesc: 'Clear RAAST PKR vouchers',
      to: '/app/settlement',
      icon: Landmark,
      badgeKey: 'pendingSettlements',
    },
    {
      step: 5,
      label: 'Audit Log',
      shortDesc: 'Treasury & system trail',
      to: '/app/audit',
      icon: ScrollText,
    },
    {
      step: 6,
      label: 'Reconciliation',
      shortDesc: 'Blockchain vs app balances',
      to: '/app/reconciliation',
      icon: Scale,
    },
  ],

  SHARIAH: [
    {
      step: 1,
      label: 'Dashboard',
      shortDesc: 'Cases & compliance',
      to: '/app',
      icon: LayoutDashboard,
    },
    {
      step: 2,
      label: 'Inheritance',
      shortDesc: "Share a late investor's gold",
      to: '/app/succession',
      icon: Scale,
    },
  ],
}

export const ROLE_PORTAL_TITLE: Record<Role, string> = {
  MAKER: 'Vault Custody Portal',
  CHECKER: 'Compliance & Audit Portal',
  TREASURY: 'Central Treasury Portal',
  SHARIAH: 'Shariah Governance Portal',
  INVESTOR: 'Personal Gold Account',
}

export const ROLE_LABEL: Record<Role, string> = {
  MAKER: 'Vault Maker',
  CHECKER: 'Compliance Checker',
  TREASURY: 'Treasury Admin',
  SHARIAH: 'Shariah Officer',
  INVESTOR: 'Investor',
}

export const ROLE_DESC: Record<Role, string> = {
  MAKER: 'Physical gold bar intake and cryptographic assay registration',
  CHECKER: 'Independent dual-control verification for bullion custody and investor KYC',
  TREASURY: '24K spot pricing, 1:1 IGLD issuance, and interbank PKR clearing',
  SHARIAH: 'Inheritance cases and Shariah compliance',
  INVESTOR: '1:1 vaulted 24K gold ownership, instant P2P transfers, and PKR redemption',
}

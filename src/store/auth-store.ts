import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Role = 'MAKER' | 'CHECKER' | 'TREASURY' | 'SHARIAH' | 'INVESTOR'
/** Backend RoleName -> UI role */
const MAP: Record<string, Role> = { VAULT_MAKER: 'MAKER', COMPLIANCE_CHECKER: 'CHECKER', TREASURY_ADMIN: 'TREASURY', SHARIAH_OFFICER: 'SHARIAH', INVESTOR: 'INVESTOR' }
export type SessionUser = { id: number; email: string; name: string; role: Role }

type S = { token: string | null; user: SessionUser | null; login: (token: string, u: any) => void; logout: () => void }
export const useAuth = create<S>()(persist((set) => ({
  token: null, user: null,
  login: (token, u) => set({ token, user: { id: u.id, email: u.email, name: u.full_name, role: MAP[u.role?.name] ?? 'INVESTOR' } }),
  logout: () => set({ token: null, user: null }),
}), { name: 'goldpas-auth' }))

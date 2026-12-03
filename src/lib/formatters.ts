/** Backend sends Decimals as strings, so always coerce with n(). */
export const n = (v: unknown) => Number(v ?? 0)
export const grams = (v: unknown) => `${new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(n(v))} g`
export const pkr = (v: unknown) => `Rs. ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(n(v))}`
export const shortHash = (h?: string | null) => (h && h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h ?? '—')
export const when = (s?: string | null) => (s ? s.slice(0, 16).replace('T', ' ') : '—')

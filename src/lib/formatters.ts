/** Backend sends Decimals as strings, so always coerce with n(). */
export const n = (v: unknown): number => {
  const parsed = Number(v ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

export const grams = (v: unknown) =>
  `${new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(n(v))} g`

export const pkr = (v: unknown) =>
  `Rs. ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(n(v))}`

export const intFmt = (v: unknown) =>
  new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Math.round(n(v)))

export const blockFmt = (v?: number | string | null) =>
  v !== null && v !== undefined && v !== '' ? `#${intFmt(v)}` : '—'

export const shortHash = (h?: string | null) =>
  h && h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h || '—'

export const when = (s?: string | null) => (s ? s.slice(0, 16).replace('T', ' ') : '—')

export const whenFull = (s?: string | number | null): string => {
  if (s === null || s === undefined || s === '') return '—'
  if (typeof s === 'number') {
    const ms = s > 1e12 ? s : s * 1000
    const iso = new Date(ms).toISOString()
    return iso.slice(0, 19).replace('T', ' ')
  }
  const str = String(s)
  if (/^\d+$/.test(str)) {
    const num = Number(str)
    const ms = num > 1e12 ? num : num * 1000
    return new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
  }
  return str.slice(0, 19).replace('T', ' ')
}

export const gweiFmt = (wei?: string | number | null): string => {
  if (wei === null || wei === undefined || wei === '') return '—'
  const val = Number(wei)
  if (!Number.isFinite(val)) return String(wei)
  const gwei = val / 1e9
  return `${new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(gwei)} Gwei`
}

export const rpcDisplay = (url?: string | null): string => {
  if (!url) return '127.0.0.1:8545'
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

/** Public block explorer for known chains (local chains have none). */
const EXPLORERS: Record<number, string> = {
  1: 'https://etherscan.io',
  11155111: 'https://sepolia.etherscan.io',
  17000: 'https://holesky.etherscan.io',
  137: 'https://polygonscan.com',
  80002: 'https://amoy.polygonscan.com',
}
export const explorerTxUrl = (chainId?: number | null, hash?: string | null): string | null =>
  chainId && hash && EXPLORERS[chainId] ? `${EXPLORERS[chainId]}/tx/${hash}` : null
export const explorerAddressUrl = (chainId?: number | null, address?: string | null): string | null =>
  chainId && address && EXPLORERS[chainId] ? `${EXPLORERS[chainId]}/address/${address}` : null

export const actionLabel = (s?: string | null): string => {
  if (!s) return '—'
  return s.replaceAll('_', ' ')
}

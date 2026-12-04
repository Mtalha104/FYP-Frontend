type InspectHandler = (txHash: string) => void

let inspectHandler: InspectHandler | null = null
let pendingTxHash: string | null = null

export const INSPECT_TX_EVENT = 'goldpas:inspect-tx'

export function registerTxInspector(fn: InspectHandler | null) {
  inspectHandler = fn
  pendingTxHash = null
}

export function consumePendingTxHash(): string {
  const val = pendingTxHash ?? ''
  pendingTxHash = null
  return val
}

export function inspectTxHash(txHash: string) {
  const clean = txHash?.trim()
  if (!clean) return
  pendingTxHash = clean
  if (inspectHandler) {
    inspectHandler(clean)
  } else if (typeof window !== 'undefined') {
    const url = `/app/blockchain?tx=${encodeURIComponent(clean)}`
    window.history.pushState({}, '', url)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<string>(INSPECT_TX_EVENT, { detail: clean }))
  }
}

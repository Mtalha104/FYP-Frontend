export interface BlockchainContracts {
  kyc_registry: string
  vault_registry: string
  igld_token: string
  succession_executor: string
}

export interface BlockchainVolume {
  minted_igld_grams: string
  transferred_igld_grams: string
  burned_igld_grams: string
  total_igld_volume_grams: string
  verified_vault_gold_grams: string
  settled_pkr_volume: string
}

export interface CumulativeSeriesPoint {
  index: number
  timestamp: string
  tx_hash: string
  action: string
  module: string
  block_number: number | null
  cumulative_tx_count: number
  delta_grams: string
  cumulative_volume_grams: string
}

export interface ModuleBreakdownItem {
  module: string
  count: number
}

export interface BlockchainSummary {
  chain_connected: boolean
  chain_id: number
  rpc_url: string
  latest_block: number
  relayer_address: string
  contracts: BlockchainContracts
  total_blockchain_transactions: number
  total_cumulative_transactions: number
  onchain_confirmed_count: number
  offchain_lifecycle_events: number
  volume: BlockchainVolume
  cumulative_series: CumulativeSeriesPoint[]
  module_breakdown: ModuleBreakdownItem[]
}

export interface OnchainReceiptSummary {
  verified_onchain: boolean
  status: 'CONFIRMED' | 'UNVERIFIED_OFFLINE' | 'REVERTED' | string
  block_number: number | null
  block_hash: string | null
  block_timestamp: string | null
  from_address: string | null
  to_address: string | null
  contract_name: string | null
  gas_used: number | null
  confirmations: number
  log_count: number
  nonce: number | null
}

export interface LifecycleStage {
  stage: 'INITIATED' | 'COMPLIANCE_CHECK' | 'RELAYER_SIGNED' | 'MINED_ONCHAIN' | 'FINALIZED' | string
  label: string
  status: 'COMPLETED' | 'PENDING' | 'FAILED' | string
  timestamp: string | null
  actor: string | null
  detail: string | null
}

export interface RawReceiptLog {
  log_index: number
  address: string
  topics: string[]
  data?: string | null
  event_name?: string | null
}

export interface RawReceipt {
  transaction_index?: number | null
  effective_gas_price?: string | number | null
  input_preview?: string | null
  logs?: RawReceiptLog[]
}

export interface BlockchainTransaction {
  tx_hash: string
  module: string
  action: string
  entity_type: string | null
  entity_id: string | number | null
  actor_email: string | null
  amount_grams: string | number | null
  amount_pkr: string | number | null
  created_at: string
  onchain: OnchainReceiptSummary
  lifecycle: LifecycleStage[]
  raw_receipt?: RawReceipt | null
}

export const CANONICAL_STAGES: { stage: string; defaultLabel: string }[] = [
  { stage: 'INITIATED', defaultLabel: 'Initiated' },
  { stage: 'COMPLIANCE_CHECK', defaultLabel: 'Compliance & Parity Check' },
  { stage: 'RELAYER_SIGNED', defaultLabel: 'Relayer Signed & Broadcast' },
  { stage: 'MINED_ONCHAIN', defaultLabel: 'Mined On-Chain' },
  { stage: 'FINALIZED', defaultLabel: 'Ledger Finalized' },
]

export function normalizeTransactions(raw: unknown): BlockchainTransaction[] {
  if (Array.isArray(raw)) return raw as BlockchainTransaction[]
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.transactions)) return obj.transactions as BlockchainTransaction[]
    if (Array.isArray(obj.items)) return obj.items as BlockchainTransaction[]
  }
  return []
}

export function normalizeLifecycle(
  stages?: LifecycleStage[] | null,
  blockNumber?: number | null,
): LifecycleStage[] {
  const existing = Array.isArray(stages) ? stages : []
  if (existing.length === 0) {
    return CANONICAL_STAGES.map((c) => ({
      stage: c.stage,
      label: c.stage === 'MINED_ONCHAIN' && blockNumber != null ? `Mined in Block #${blockNumber}` : c.defaultLabel,
      status: 'PENDING',
      timestamp: null,
      actor: null,
      detail: null,
    }))
  }
  return existing.map((s) => {
    if (s.stage === 'MINED_ONCHAIN' && blockNumber != null && !s.label.includes('#')) {
      return { ...s, label: `Mined in Block #${blockNumber}` }
    }
    return s
  })
}

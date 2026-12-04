import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Card, KpiTile, TxHashBadge } from '../components/ui'
import {
  BlockchainExplorer,
  CumulativeLedgerChart,
  LifecycleInspector,
  filterTransactions,
} from '../features/blockchain/blockchain'
import { registerTxInspector } from '../lib/navigation'
import type { BlockchainSummary, BlockchainTransaction } from '../types/blockchain'

const TX_MINT = '0x1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff'
const TX_BAR = '0xaaaa222233334444555566667777888899990000aaaabbbbccccddddeeee9999'

const MOCK_SUMMARY: BlockchainSummary = {
  chain_connected: true,
  chain_id: 31337,
  rpc_url: 'http://127.0.0.1:8545',
  latest_block: 14,
  relayer_address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
  contracts: {
    kyc_registry: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    vault_registry: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
    igld_token: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
    succession_executor: '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9',
  },
  total_blockchain_transactions: 6,
  total_cumulative_transactions: 9,
  onchain_confirmed_count: 6,
  offchain_lifecycle_events: 3,
  volume: {
    minted_igld_grams: '1000.0000',
    transferred_igld_grams: '250.0000',
    burned_igld_grams: '50.0000',
    total_igld_volume_grams: '1300.0000',
    verified_vault_gold_grams: '1000.0000',
    settled_pkr_volume: '1425000',
  },
  cumulative_series: [
    {
      index: 1,
      timestamp: '2026-12-04T01:10:00Z',
      tx_hash: TX_BAR,
      action: 'VERIFY_BAR',
      module: 'CUSTODY',
      block_number: 10,
      cumulative_tx_count: 1,
      delta_grams: '1000.0000',
      cumulative_volume_grams: '1000.0000',
    },
    {
      index: 2,
      timestamp: '2026-12-04T01:20:00Z',
      tx_hash: TX_MINT,
      action: 'MINT_IGLD',
      module: 'TOKENIZATION',
      block_number: 14,
      cumulative_tx_count: 2,
      delta_grams: '300.0000',
      cumulative_volume_grams: '1300.0000',
    },
  ],
  module_breakdown: [
    { module: 'CUSTODY', count: 3 },
    { module: 'TOKENIZATION', count: 3 },
  ],
}

const MOCK_TXS: BlockchainTransaction[] = [
  {
    tx_hash: TX_MINT,
    module: 'TOKENIZATION',
    action: 'MINT_IGLD',
    entity_type: 'TokenIssuance',
    entity_id: 1,
    actor_email: 'treasury@goldpas.pk',
    amount_grams: '300.0000',
    amount_pkr: null,
    created_at: '2026-12-04T01:20:00Z',
    onchain: {
      verified_onchain: true,
      status: 'CONFIRMED',
      block_number: 14,
      block_hash: '0x9999888877776666555544443333222211110000aaaabbbbccccddddeeee1111',
      block_timestamp: '2026-12-04T01:20:02Z',
      from_address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      to_address: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
      contract_name: 'InstitutionalGoldToken',
      gas_used: 94210,
      confirmations: 1,
      log_count: 1,
      nonce: 8,
    },
    lifecycle: [
      {
        stage: 'INITIATED',
        label: 'Initiated',
        status: 'COMPLETED',
        timestamp: '2026-12-04T01:19:50Z',
        actor: 'treasury@goldpas.pk',
        detail: 'Treasury initiated IGLD mint against verified gold bar #1.',
      },
      {
        stage: 'COMPLIANCE_CHECK',
        label: 'Compliance & Parity Check',
        status: 'COMPLETED',
        timestamp: '2026-12-04T01:19:55Z',
        actor: 'GoldVaultRegistry',
        detail: '1:1 bullion backing ratio and unminted bar capacity verified.',
      },
      {
        stage: 'RELAYER_SIGNED',
        label: 'Relayer Signed & Broadcast',
        status: 'COMPLETED',
        timestamp: '2026-12-04T01:20:00Z',
        actor: '0xf39Fd6…b92266',
        detail: 'Signed with nonce #8 and broadcast to RPC 127.0.0.1:8545.',
      },
      {
        stage: 'MINED_ONCHAIN',
        label: 'Mined in Block #14',
        status: 'COMPLETED',
        timestamp: '2026-12-04T01:20:02Z',
        actor: 'Chain 31337',
        detail: 'Confirmed in block #14 consuming 94,210 gas.',
      },
      {
        stage: 'FINALIZED',
        label: 'Ledger Finalized',
        status: 'COMPLETED',
        timestamp: '2026-12-04T01:20:03Z',
        actor: 'system',
        detail: 'Off-chain audit log anchored with EVM transaction receipt.',
      },
    ],
    raw_receipt: {
      transaction_index: 0,
      effective_gas_price: '1000000000',
      input_preview: '0x40c10f19000000000000000000000000',
      logs: [
        {
          log_index: 0,
          address: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
          topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'],
        },
      ],
    },
  },
  {
    tx_hash: TX_BAR,
    module: 'CUSTODY',
    action: 'VERIFY_BAR',
    entity_type: 'GoldBar',
    entity_id: 1,
    actor_email: 'checker@goldpas.pk',
    amount_grams: '1000.0000',
    amount_pkr: null,
    created_at: '2026-12-04T01:10:00Z',
    onchain: {
      verified_onchain: true,
      status: 'CONFIRMED',
      block_number: 10,
      block_hash: '0x7777888877776666555544443333222211110000aaaabbbbccccddddeeee2222',
      block_timestamp: '2026-12-04T01:10:01Z',
      from_address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      to_address: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
      contract_name: 'GoldVaultRegistry',
      gas_used: 112400,
      confirmations: 5,
      log_count: 1,
      nonce: 5,
    },
    lifecycle: [],
  },
]

describe('Blockchain Explorer & 5-Stage Lifecycle Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    registerTxInspector(null)
    window.history.replaceState({}, '', '/app/blockchain')
  })

  it('filters transactions accurately by module and hash/actor search', () => {
    expect(filterTransactions(MOCK_TXS, 'ALL', '')).toHaveLength(2)
    expect(filterTransactions(MOCK_TXS, 'TOKENIZATION', '')).toHaveLength(1)
    expect(filterTransactions(MOCK_TXS, 'CUSTODY', '')[0].tx_hash).toBe(TX_BAR)
    expect(filterTransactions(MOCK_TXS, 'ALL', '0x11112222')).toHaveLength(1)
    expect(filterTransactions(MOCK_TXS, 'ALL', 'checker@goldpas.pk')[0].tx_hash).toBe(TX_BAR)
    expect(filterTransactions(MOCK_TXS, 'ALL', 'nonexistent')).toHaveLength(0)
  })

  it('renders CumulativeLedgerChart SVG curves, view toggles, and vertex selection', () => {
    const onSelect = vi.fn()
    render(<CumulativeLedgerChart series={MOCK_SUMMARY.cumulative_series} onSelectTx={onSelect} />)

    expect(screen.getByText(/Cumulative Transactions & Gold Volume/i)).toBeInTheDocument()
    expect(screen.getByText('1,300.00 g')).toBeInTheDocument()

    const volTab = screen.getByRole('tab', { name: /Gold Volume/i })
    fireEvent.click(volTab)
    expect(volTab).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByText('0x111122…eeffff'))
    expect(onSelect).toHaveBeenCalledWith(TX_MINT)
  })

  it('renders all 5 stages, EVM receipt telemetry, and event logs in LifecycleInspector', () => {
    render(<LifecycleInspector tx={MOCK_TXS[0]} />)

    expect(screen.getByText('CONFIRMED')).toBeInTheDocument()
    expect(screen.getByText('Initiated')).toBeInTheDocument()
    expect(screen.getByText('Compliance & Parity Check')).toBeInTheDocument()
    expect(screen.getByText('Relayer Signed & Broadcast')).toBeInTheDocument()
    expect(screen.getByText('Mined in Block #14')).toBeInTheDocument()
    expect(screen.getByText('Ledger Finalized')).toBeInTheDocument()
    expect(screen.getByText('94,210')).toBeInTheDocument()
    expect(screen.getByText(/InstitutionalGoldToken/i)).toBeInTheDocument()
    expect(screen.getByText('topic[0]')).toBeInTheDocument()
  })

  it('wires TxHashBadge click directly to lifecycle inspector navigation', () => {
    const spy = vi.fn()
    registerTxInspector(spy)
    render(<TxHashBadge hash={TX_MINT} />)

    fireEvent.click(screen.getByText('0x111122…eeffff'))
    expect(spy).toHaveBeenCalledWith(TX_MINT)
  })

  it('prevents bg-paper cascade override on dark-accent KpiTile and Card components', () => {
    const { container } = render(
      <div>
        <KpiTile accent label="Backing ratio" value="238.1%" />
        <Card tone="forest">Volume Card</Card>
        <Card className="bg-forest border-forest text-white">Custom Forest Card</Card>
      </div>,
    )
    const cards = container.querySelectorAll('.rounded-\\[14px\\]')
    expect(cards).toHaveLength(3)
    cards.forEach((el) => {
      expect(el.className).toContain('bg-forest')
      expect(el.className).not.toContain('bg-paper')
      expect(el.className).not.toContain('border-line')
    })
  })

  it('shows explicit Transaction Not Found state for unknown ?tx= deep-links and clears cleanly', async () => {
    const UNKNOWN = '0xdeadbeef0000111122223333444455556666777788889999aaaabbbbccccdddd'
    window.history.replaceState({}, '', `/app/blockchain?tx=${UNKNOWN}`)

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes(`/api/blockchain/transactions/${UNKNOWN}`)) {
        return new Response(JSON.stringify({ detail: 'Transaction not found on ledger' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        })
      }
      const payload = url.includes('/api/blockchain/transactions') ? MOCK_TXS : MOCK_SUMMARY
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <BlockchainExplorer />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('Transaction Not Found')).toBeInTheDocument()
    })
    expect(screen.getByText(UNKNOWN)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Clear selection/i }))
    expect(screen.queryByText('Transaction Not Found')).not.toBeInTheDocument()
    expect(window.location.search).toBe('')
  })

  it('renders full BlockchainExplorer telemetry, volume metrics, filters, and inspector end-to-end', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      let payload: unknown = MOCK_SUMMARY
      if (url.includes(`/api/blockchain/transactions/${TX_BAR}`)) {
        payload = MOCK_TXS[1]
      } else if (url.includes(`/api/blockchain/transactions/${TX_MINT}`)) {
        payload = MOCK_TXS[0]
      } else if (url.includes('/api/blockchain/transactions')) {
        payload = MOCK_TXS
      }
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <BlockchainExplorer />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('RPC CONNECTED')).toBeInTheDocument()
    })

    expect(screen.getByText(/127\.0\.0\.1:8545 · Chain 31337/i)).toBeInTheDocument()
    expect(screen.getByText('Rs. 1,425,000')).toBeInTheDocument()
    expect(screen.getByText('Mined in Block #14')).toBeInTheDocument()

    // Filter by CUSTODY module button
    const searchInput = screen.getByLabelText('Search blockchain transactions')
    fireEvent.change(searchInput, { target: { value: 'checker@goldpas.pk' } })
    expect(screen.getByText('0xaaaa22…ee9999')).toBeInTheDocument()
    expect(screen.queryByText('treasury@goldpas.pk')).toBeInTheDocument() // still in active inspector until new row clicked

    // Click the filtered CUSTODY row to switch inspector to Block #10
    fireEvent.click(screen.getByText('0xaaaa22…ee9999'))
    await waitFor(() => {
      expect(screen.getByText('Mined in Block #10')).toBeInTheDocument()
    })
  })
})

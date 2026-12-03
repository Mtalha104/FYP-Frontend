import { useGet } from '../../queries'
import { DataTable, PageHeader, TxHashBadge } from '../../components/ui'
import { when } from '../../lib/formatters'

export function Audit() {
  const q = useGet('/api/logs')
  return (<><PageHeader title="Audit Trail" sub="Off-chain actions paired with their on-chain transaction hashes." />
    <DataTable error={q.error} data={q.data ?? []} cols={[['Time', (r) => when(r.created_at)], ['Actor', (r) => r.actor_email ?? 'system'], ['Module', (r) => r.module], ['Action', (r) => r.action], ['Entity', (r) => (r.entity_type ? `${r.entity_type} ${r.entity_id ?? ''}` : '—')], ['Tx', (r) => (r.tx_hash ? <TxHashBadge hash={r.tx_hash} /> : '—')]]} /></>)
}

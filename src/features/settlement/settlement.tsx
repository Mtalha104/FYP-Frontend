import { useState } from 'react'
import { useGet, usePost } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Button, Card, DataTable, Field, PageHeader, Result, Select, Tag, TxHashBadge } from '../../components/ui'
import { grams, pkr, n, when } from '../../lib/formatters'

const LIST = '/api/settlement/redemptions'
export function Settlement() {
  const role = useAuth((s) => s.user?.role); const list = useGet(LIST); const lk = useGet('/api/lookups/master').data
  const redeem = usePost('/api/settlement/redeem', [LIST, '/api/portfolio/me']); const clear = usePost((v) => `${LIST}/${v._id}/clear`, [LIST])
  const [g, setG] = useState(''); const [bank, setBank] = useState(''); const [ref, setRef] = useState('')
  const gross = n(g) * n(lk?.current_gold_rate?.pkr_per_gram)
  return (<>
    <PageHeader title="PKR Settlement" sub="Redeeming burns IGLD on-chain and issues a simulated bank voucher." />
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      {role === 'INVESTOR' && <Card><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); redeem.mutate({ grams: Number(g), bank_code: bank }, { onSuccess: () => setG('') }) }}>
        <Field label="IGLD to redeem (g)" type="number" step="0.0001" min="0.0001" value={g} onChange={(e) => setG(e.target.value)} required />
        <Select label="Settlement bank" value={bank} onChange={(e) => setBank(e.target.value)} required><option value="">Select…</option>{lk?.banks?.map((b: any) => <option key={b.id} value={b.code}>{b.name}</option>)}</Select>
        <p className="rounded-lg bg-ivory p-3 text-sm">Estimated gross: <b className="num">{pkr(gross)}</b><br /><span className="text-xs text-muted">The exact fee and net payout are calculated by the backend on submit.</span></p>
        <Button className="w-full" disabled={redeem.isPending}>Redeem to PKR</Button><Result m={redeem} /></form></Card>}
      <div className={role === 'INVESTOR' ? '' : 'xl:col-span-2'}>
        {role === 'TREASURY' && <Field className="mb-3 max-w-sm" label="Bank clearing reference (for Clear)" placeholder="CLR-2026-0001" value={ref} onChange={(e) => setRef(e.target.value)} />}
        <DataTable error={list.error} data={list.data ?? []} cols={[['Voucher', (r) => r.voucher_number], ['When', (r) => when(r.created_at)], ['Grams', (r) => grams(r.grams_redeemed)], ['Gross', (r) => pkr(r.gross_pkr)], ['Fee', (r) => pkr(r.fee_pkr)], ['Net payout', (r) => <b>{pkr(r.net_pkr_payout)}</b>],
          ['Status', (r) => <Tag v={r.status} />], ['Burn Tx', (r) => (r.burn_tx_hash ? <TxHashBadge hash={r.burn_tx_hash} /> : '—')],
          ['', (r) => role === 'TREASURY' && r.status !== 'CLEARED' ? <Button variant="ghost" disabled={ref.length < 4} onClick={() => clear.mutate({ _id: r.id, clearing_reference: ref })}>Clear</Button> : null]]} />
        <div className="mt-3"><Result m={clear} /></div></div>
    </div></>)
}

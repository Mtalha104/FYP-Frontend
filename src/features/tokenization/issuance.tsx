import { useState } from 'react'
import { useGet, usePost } from '../../queries'
import { BARS } from '../vault/vault'
import { Button, Card, DataTable, Field, PageHeader, Result, Select, TxHashBadge } from '../../components/ui'
import { grams, pkr, n, when } from '../../lib/formatters'

const MINTS = '/api/tokenization/mints'
export function Issuance() {
  const bars = useGet(BARS); const mints = useGet(MINTS); const rate = useGet('/api/lookups/gold-rate')
  const mint = usePost('/api/tokenization/mint', [BARS, MINTS]); const setRate = usePost('/api/lookups/gold-rate', ['/api/lookups/gold-rate'])
  const verified = (bars.data ?? []).filter((b: any) => b.status === 'VERIFIED')
  const [barId, setBarId] = useState(''); const [amt, setAmt] = useState(''); const [pk, setPk] = useState('')
  const bar = verified.find((b: any) => String(b.id) === barId)
  const minted = (mints.data ?? []).filter((m: any) => String(m.gold_bar_id) === barId).reduce((s: number, m: any) => s + n(m.minted_grams), 0)
  const free = bar ? n(bar.fine_weight_grams) - minted : 0; const over = Number(amt) > free + 1e-9
  return (<>
    <PageHeader title="Issuance Desk" sub="1 IGLD = 1 g. The contract rejects any mint above verified, unminted gold." />
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <div className="space-y-6">
        <Card><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); mint.mutate({ gold_bar_id: +barId, ...(amt ? { grams: Number(amt) } : {}) }, { onSuccess: () => setAmt('') }) }}>
          <Select label="Verified bar" value={barId} onChange={(e) => setBarId(e.target.value)} required><option value="">Select…</option>{verified.map((b: any) => <option key={b.id} value={b.id}>{b.serial_number} · {grams(b.fine_weight_grams)}</option>)}</Select>
          {bar && <p className="text-xs text-muted">Unminted on this bar: <b>{grams(free)}</b></p>}
          <Field label="Grams to mint (blank = all remaining)" type="number" step="0.0001" min="0.0001" value={amt} onChange={(e) => setAmt(e.target.value)} />
          {over && <p className="text-xs text-bad">Exceeds unminted grams on this bar.</p>}
          <Button className="w-full" disabled={!bar || over || mint.isPending}>Mint IGLD</Button><Result m={mint} /></form></Card>
        <Card><p className="text-sm text-muted">Current rate</p><p className="num font-display text-2xl">{pkr(rate.data?.pkr_per_gram)} / g</p>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); setRate.mutate({ pkr_per_gram: Number(pk) }, { onSuccess: () => setPk('') }) }}>
            <input className="w-full rounded-lg border border-line px-3 py-2 text-sm" type="number" min="1" placeholder="New PKR / gram" value={pk} onChange={(e) => setPk(e.target.value)} required /><Button disabled={setRate.isPending}>Update</Button></form><div className="mt-2"><Result m={setRate} /></div></Card>
      </div>
      <DataTable error={mints.error} data={mints.data ?? []} cols={[['When', (r) => when(r.created_at)], ['Bar', (r) => `#${r.gold_bar_id}`], ['Minted', (r) => grams(r.minted_grams)], ['Tx', (r) => <TxHashBadge hash={r.tx_hash} />]]} />
    </div></>)
}

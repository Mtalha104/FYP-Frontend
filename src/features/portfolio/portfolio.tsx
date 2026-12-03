import { useState } from 'react'
import { useGet, usePost } from '../../queries'
import { Button, Card, DataTable, Field, KpiTile, PageHeader, Result, Tag, TxHashBadge } from '../../components/ui'
import { grams, pkr, n, when } from '../../lib/formatters'

const ME = '/api/portfolio/me'
export function Portfolio() {
  const p = useGet(ME); const buy = usePost('/api/portfolio/buy', [ME]); const xfer = usePost('/api/portfolio/transfer', [ME])
  const [amt, setAmt] = useState(''); const [to, setTo] = useState(''); const [g, setG] = useState('')
  const rate = n(p.data?.current_rate_pkr_per_gram)
  return (<>
    <PageHeader title="Portfolio" sub="Buy fractional gold, send IGLD to other verified investors, and track value." />
    {p.error && <p role="alert" className="mb-4 rounded-lg bg-bad/10 p-4 text-sm text-bad">{(p.error as Error).message}</p>}
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile accent label="IGLD balance" value={grams(p.data?.igld_balance_grams)} /><KpiTile label="Current value" value={pkr(p.data?.current_value_pkr)} />
      <KpiTile label="PKR invested" value={pkr(p.data?.pkr_invested)} /><KpiTile label="Rate / gram" value={pkr(rate)} /></div>
    <div className="mb-6 grid gap-6 lg:grid-cols-2">
      <Card><h2 className="font-medium">Buy gold</h2><form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); buy.mutate({ pkr_amount: Number(amt) }, { onSuccess: () => setAmt('') }) }}>
        <Field label="Amount (PKR)" type="number" min="1" value={amt} onChange={(e) => setAmt(e.target.value)} required />
        {rate > 0 && Number(amt) > 0 && <p className="text-xs text-muted">≈ {grams(Number(amt) / rate)} at {pkr(rate)}/g</p>}
        <Button className="w-full" disabled={buy.isPending}>Purchase IGLD</Button><Result m={buy} /></form></Card>
      <Card><h2 className="font-medium">Transfer to another investor</h2><form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); xfer.mutate({ recipient_email: to, grams: Number(g) }, { onSuccess: () => { setTo(''); setG('') } }) }}>
        <Field label="Recipient email" type="email" placeholder="investor2@goldpas.pk" value={to} onChange={(e) => setTo(e.target.value)} required />
        <Field label="Grams" type="number" step="0.0001" min="0.0001" value={g} onChange={(e) => setG(e.target.value)} required />
        <Button className="w-full" disabled={xfer.isPending}>Send IGLD</Button><Result m={xfer} /></form></Card>
    </div>
    <DataTable data={p.data?.transactions ?? []} cols={[['When', (r) => when(r.created_at)], ['Type', (r) => <Tag v={r.tx_type} />], ['Grams', (r) => grams(r.grams)], ['PKR', (r) => pkr(r.pkr_amount)], ['Tx', (r) => (r.tx_hash ? <TxHashBadge hash={r.tx_hash} /> : '—')]]} />
  </>)
}

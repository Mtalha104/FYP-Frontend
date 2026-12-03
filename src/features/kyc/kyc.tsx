import { useState } from 'react'
import { useGet, usePost, asForm } from '../../queries'
import { Button, Card, DataTable, Field, PageHeader, Result, Tag } from '../../components/ui'

const wallet = () => '0x' + [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join('')

export function MyKyc() {
  const me = useGet('/api/iam/me'); const submit = usePost('/api/iam/kyc/submit', ['/api/iam/me'])
  const [f, setF] = useState({ cnic: '', iban: '', wallet: '' }); const [file, setFile] = useState<File>()
  const go = (e: React.FormEvent) => { e.preventDefault(); const fd = new FormData(); fd.append('cnic', f.cnic); fd.append('iban', f.iban); fd.append('wallet_address', f.wallet); if (file) fd.append('kyc_file', file); submit.mutate(asForm(fd)) }
  return (<>
    <PageHeader title="My KYC" sub="Submit identity details and bind the EVM wallet that will hold your IGLD." />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><p className="text-sm text-muted">Status</p><div className="mt-2"><Tag v={me.data?.kyc_status} /></div>
        <dl className="mt-4 space-y-1 text-sm"><div>Wallet: <span className="break-all font-mono text-xs">{me.data?.wallet_address ?? '—'}</span></div><div>IBAN: {me.data?.iban ?? '—'}</div><div>CNIC: {me.data?.cnic ?? '—'}</div></dl></Card>
      <Card><form onSubmit={go} className="space-y-4">
        <Field label="CNIC" placeholder="42101-1234567-1" value={f.cnic} onChange={(e) => setF({ ...f, cnic: e.target.value })} required />
        <Field label="IBAN" placeholder="PK36SCBL0000001122334455" value={f.iban} onChange={(e) => setF({ ...f, iban: e.target.value })} minLength={10} required />
        <Field label="Wallet address (0x…)" value={f.wallet} onChange={(e) => setF({ ...f, wallet: e.target.value })} minLength={42} maxLength={42} required />
        <Button type="button" variant="ghost" onClick={() => setF({ ...f, wallet: wallet() })}>Generate demo wallet</Button>
        <Field label="CNIC image (optional)" type="file" onChange={(e) => setFile(e.target.files?.[0])} />
        <Button className="w-full" disabled={submit.isPending}>Submit for review</Button><Result m={submit} /></form></Card>
    </div></>)
}

const PEND = '/api/iam/users?kyc_status=PENDING'
export function KycQueue() {
  const q = useGet(PEND); const review = usePost((v) => `/api/iam/kyc/${v._id}/review`, [PEND])
  return (<><PageHeader title="KYC Whitelist" sub="Approving whitelists the investor's wallet on-chain." />
    <DataTable error={q.error} data={q.data ?? []} empty="No pending KYC applications." cols={[['Investor', (r) => r.full_name], ['CNIC', (r) => r.cnic], ['IBAN', (r) => r.iban], ['Wallet', (r) => <span className="font-mono text-xs">{r.wallet_address}</span>],
      ['', (r) => <div className="flex gap-2"><Button onClick={() => review.mutate({ _id: r.id, approved: true })}>Approve &amp; whitelist</Button><Button variant="ghost" onClick={() => review.mutate({ _id: r.id, approved: false, notes: 'Rejected by checker' })}>Reject</Button></div>]]} />
    <div className="mt-3"><Result m={review} /></div></>)
}

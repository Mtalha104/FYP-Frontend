import { useState } from 'react'
import { useGet, usePost, asForm } from '../../queries'
import { Button, Card, DataTable, Field, PageHeader, Result, Select, Tag, TxHashBadge } from '../../components/ui'
import { grams, shortHash, when } from '../../lib/formatters'
import { sha256File } from '../../lib/sha256'

export const BARS = '/api/custody/bars'
const barCols = (extra?: (r: any) => React.ReactNode): [string, (r: any) => React.ReactNode][] => [
  ['Serial', (r) => r.serial_number], ['Gross', (r) => grams(r.gross_weight_grams)], ['Fine', (r) => grams(r.fine_weight_grams)], ['Status', (r) => <Tag v={r.status} />],
  ['Assay SHA-256', (r) => <span className="font-mono text-xs">{shortHash(r.assay_doc_hash)}</span>], ['Tx', (r) => (r.tx_hash ? <TxHashBadge hash={r.tx_hash} /> : '—')],
  ...(extra ? [['', extra] as [string, (r: any) => React.ReactNode]] : [])]

export function NewBar() {
  const list = useGet(BARS); const lk = useGet('/api/lookups/master').data; const submit = usePost(BARS, [BARS])
  const [f, setF] = useState({ serial: '', vault: '', refiner: '', purity: '', gross: '', fine: '', enc: false }); const [file, setFile] = useState<File>(); const [hash, setHash] = useState('')
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const go = (e: React.FormEvent) => { e.preventDefault(); const fd = new FormData()
    fd.append('serial_number', f.serial); fd.append('vault_id', f.vault); fd.append('refiner_id', f.refiner); fd.append('purity_id', f.purity)
    fd.append('gross_weight_grams', f.gross); if (f.fine) fd.append('declared_fine_weight_grams', f.fine); fd.append('is_encumbered', String(f.enc)); if (file) fd.append('assay_file', file)
    submit.mutate(asForm(fd)) }
  return (<>
    <PageHeader title="Onboard Gold Bar" sub="Register a physical bar. A Checker must verify it before anything can be minted." />
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <Card><form onSubmit={go} className="space-y-4">
        <Field label="Bar serial" value={f.serial} onChange={set('serial')} placeholder="PK-KHI-2026-101" required />
        <Select label="Vault" value={f.vault} onChange={set('vault')} required><option value="">Select…</option>{lk?.vaults?.map((v: any) => <option key={v.id} value={v.id}>{v.name} ({v.city})</option>)}</Select>
        <Select label="Refiner" value={f.refiner} onChange={set('refiner')} required><option value="">Select…</option>{lk?.refiners?.map((v: any) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select>
        <Select label="Purity" value={f.purity} onChange={set('purity')} required><option value="">Select…</option>{lk?.purities?.map((v: any) => <option key={v.id} value={v.id} disabled={!v.is_mintable}>{v.code} · {v.karat}{v.is_mintable ? '' : ' (not mintable)'}</option>)}</Select>
        <div className="grid grid-cols-2 gap-3"><Field label="Gross weight (g)" type="number" step="0.0001" min="0.0001" value={f.gross} onChange={set('gross')} required />
          <Field label="Fine weight (g, optional)" type="number" step="0.0001" value={f.fine} onChange={set('fine')} /></div>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.enc} onChange={set('enc')} /> Bar is pledged / encumbered</label>
        <Field label="Assay certificate (PDF)" type="file" accept="application/pdf" required onChange={async (e) => { const x = e.target.files?.[0]; setFile(x); setHash(x ? await sha256File(x) : '') }} />
        {hash && <p className="break-all rounded-lg bg-ivory p-2 font-mono text-xs">SHA-256: {hash}</p>}
        <Button className="w-full" disabled={submit.isPending}>Submit to Checker</Button><Result m={submit} /></form></Card>
      <div><h2 className="mb-3 font-medium">Vault inventory</h2><DataTable cols={barCols()} data={list.data ?? []} error={list.error} /></div>
    </div></>)
}

const CHECKS = ['Serial matches the certificate', 'Weight matches the certificate', 'Purity is mintable (≥ 995.0)', 'Refiner is accredited', 'Document hash matches the upload']
export function CheckerQueue() {
  const list = useGet(BARS); const [sel, setSel] = useState<any>(); const [ok, setOk] = useState(CHECKS.map(() => false)); const [notes, setNotes] = useState('')
  const verify = usePost((v) => `${BARS}/${v._id}/verify`, [BARS]); const pending = (list.data ?? []).filter((b: any) => b.status === 'PENDING_VERIFICATION')
  const done = () => { setSel(undefined); setOk(CHECKS.map(() => false)); setNotes('') }
  return (<>
    <PageHeader title="Checker Queue" sub="Approving registers the bar and its assay hash on-chain." />
    <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
      <DataTable cols={barCols((r) => <Button variant="ghost" onClick={() => setSel(r)}>Review</Button>)} data={pending} error={list.error} empty="No bars awaiting review." />
      {sel && <Card><h2 className="font-display text-xl">{sel.serial_number}</h2>
        <dl className="mt-3 space-y-1 text-sm"><div>Gross: <b>{grams(sel.gross_weight_grams)}</b> · Fine: <b>{grams(sel.fine_weight_grams)}</b></div><div>Registered: {when(sel.created_at)}</div>
          <div className="break-all">SHA-256: <span className="font-mono text-xs">{sel.assay_doc_hash}</span></div>{sel.is_encumbered && <div className="text-bad">Flagged as encumbered</div>}</dl>
        <ul className="mt-4 space-y-2">{CHECKS.map((c, i) => <li key={c}><label className="flex gap-2 text-sm"><input type="checkbox" checked={ok[i]} onChange={() => setOk(ok.map((x, j) => (j === i ? !x : x)))} />{c}</label></li>)}</ul>
        <Field className="mt-4" label="Notes (required to reject)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button className="mt-4 w-full" disabled={!ok.every(Boolean) || verify.isPending} onClick={() => verify.mutate({ _id: sel.id, approved: true, notes: notes || null }, { onSuccess: done })}>Approve &amp; register on-chain</Button>
        <Button variant="ghost" className="mt-2 w-full" disabled={!notes || verify.isPending} onClick={() => verify.mutate({ _id: sel.id, approved: false, notes }, { onSuccess: done })}>Reject</Button>
        <div className="mt-3"><Result m={verify} /></div></Card>}
    </div></>)
}

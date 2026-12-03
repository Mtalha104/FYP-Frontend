import { useState } from 'react'
import { useGet, usePost, asForm } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Button, Card, DataTable, Field, PageHeader, Result, Select, Tag, TxHashBadge } from '../../components/ui'
import { grams } from '../../lib/formatters'

const CASES = '/api/succession/cases'
const REL = ['SPOUSE_WIFE', 'SPOUSE_HUSBAND', 'SON', 'DAUGHTER', 'FATHER', 'MOTHER']
const blank = () => ({ heir_name: '', relationship_type: 'SPOUSE_WIFE', heir_wallet: '' })

export function Succession() {
  const role = useAuth((s) => s.user?.role); const cases = useGet(CASES); const users = useGet('/api/iam/users', role !== 'INVESTOR')
  const freeze = usePost('/api/succession/freeze', [CASES]); const exec = usePost((v) => `${CASES}/${v._id}/execute`, [CASES])
  const [who, setWho] = useState(''); const [death, setDeath] = useState<File>(); const [frc, setFrc] = useState<File>()
  const [sel, setSel] = useState<any>(); const [heirs, setHeirs] = useState([blank()])
  const investors = (users.data ?? []).filter((u: any) => u.role?.name === 'INVESTOR')
  const nameOf = (id: number) => (users.data ?? []).find((u: any) => u.id === id)?.full_name ?? `User #${id}`
  const setHeir = (i: number, k: string, v: string) => setHeirs(heirs.map((h, j) => (j === i ? { ...h, [k]: v } : h)))
  const doFreeze = (e: React.FormEvent) => { e.preventDefault(); const fd = new FormData(); fd.append('deceased_user_id', who); if (death) fd.append('death_cert_file', death); if (frc) fd.append('frc_doc_file', frc); freeze.mutate(asForm(fd)) }
  const shown = (cases.data ?? []).find((c: any) => c.id === sel?.id) ?? sel
  return (<>
    <PageHeader title="Shariah Succession" sub="Freeze the deceased investor's wallet, then execute the Faraid split atomically." />
    <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
      {role === 'SHARIAH' && <Card><h2 className="font-medium">1 · Verify death &amp; freeze</h2><form onSubmit={doFreeze} className="mt-3 space-y-4">
        <Select label="Deceased investor" value={who} onChange={(e) => setWho(e.target.value)} required><option value="">Select…</option>{investors.map((u: any) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</Select>
        <Field label="Death certificate" type="file" onChange={(e) => setDeath(e.target.files?.[0])} required /><Field label="Family registration certificate (FRC)" type="file" onChange={(e) => setFrc(e.target.files?.[0])} required />
        <Button className="w-full" disabled={freeze.isPending}>Open case &amp; freeze wallet</Button><Result m={freeze} /></form></Card>}
      <div className={role === 'SHARIAH' ? '' : 'xl:col-span-2'}>
        <DataTable error={cases.error} data={cases.data ?? []} cols={[['Case', (r) => `#${r.id}`], ['Deceased', (r) => nameOf(r.deceased_user_id)], ['Estate', (r) => grams(r.total_estate_grams)], ['Status', (r) => <Tag v={r.status} />],
          ['Freeze Tx', (r) => (r.freeze_tx_hash ? <TxHashBadge hash={r.freeze_tx_hash} /> : '—')], ['', (r) => <Button variant="ghost" onClick={() => setSel(r)}>Open</Button>]]} />
        {shown && <Card className="mt-6"><h2 className="font-display text-xl">Case #{shown.id} · <Tag v={shown.status} /></h2>
          {shown.heirs?.length > 0 && <div className="mt-4"><DataTable data={shown.heirs} cols={[['Heir', (r) => r.heir_name], ['Relation', (r) => r.relationship_type.replace('_', ' ')], ['Share', (r) => `${(r.share_bps / 100).toFixed(2)}% (${r.share_bps} bp)`], ['Allocated', (r) => grams(r.allocated_grams)]]} />
            {shown.execution_tx_hash && <p className="mt-3 text-sm">Execution Tx <TxHashBadge hash={shown.execution_tx_hash} /></p>}</div>}
          {role === 'SHARIAH' && shown.status !== 'EXECUTED' && <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); exec.mutate({ _id: shown.id, heirs }) }}>
            <h3 className="font-medium">2 · Heirs (KYC-whitelisted wallets) → Faraid shares are computed by the backend</h3>
            {heirs.map((h, i) => <div key={i} className="grid gap-2 md:grid-cols-[1fr_160px_1.4fr]">
              <input className="rounded-lg border border-line px-3 py-2 text-sm" placeholder="Heir name" minLength={2} value={h.heir_name} onChange={(e) => setHeir(i, 'heir_name', e.target.value)} required />
              <select className="rounded-lg border border-line bg-white px-2 text-sm" value={h.relationship_type} onChange={(e) => setHeir(i, 'relationship_type', e.target.value)}>{REL.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select>
              <input className="rounded-lg border border-line px-3 py-2 font-mono text-xs" placeholder="0x… (42 chars)" minLength={42} maxLength={42} value={h.heir_wallet} onChange={(e) => setHeir(i, 'heir_wallet', e.target.value)} required /></div>)}
            <div className="flex gap-2"><Button type="button" variant="ghost" onClick={() => setHeirs([...heirs, blank()])}>+ Add heir</Button><Button disabled={exec.isPending}>Execute distribution</Button></div><Result m={exec} /></form>}
        </Card>}
      </div></div></>)
}

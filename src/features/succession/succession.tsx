import { useMemo, useState } from 'react'
import { BookOpen, Blocks, CheckCircle2, Clock, FileCheck2, FolderOpen, PauseCircle, Plus, Scale, ShieldAlert, Trash2, Users } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import clsx from 'clsx'
import { useQuery } from '@tanstack/react-query'
import { useGet, usePost, asForm } from '../../queries'
import { api } from '../../lib/api'
import { useAuth } from '../../store/auth-store'
import {
  Button,
  Card,
  Chip,
  CopyableHex,
  EmptyState,
  Field,
  PageHeader,
  Result,
  Segmented,
  Select,
  Tag,
  TxHashBadge,
} from '../../components/ui'
import { grams, n } from '../../lib/formatters'
import { InheritanceGuide } from './inheritance-guide'

const CASES = '/api/succession/cases'
const REL = ['SPOUSE_WIFE', 'SPOUSE_HUSBAND', 'SON', 'DAUGHTER', 'FATHER', 'MOTHER', 'BROTHER', 'SISTER']
const PIE_COLORS = ['#0B2545', '#C9972B', '#2459C4', '#E2B54C', '#0E7A55', '#8A6414']

const blank = () => ({ heir_name: '', relationship_type: 'SPOUSE_WIFE', heir_wallet: '' })

export const RELATION_LABEL: Record<string, string> = {
  SPOUSE_WIFE: 'Wife',
  SPOUSE_HUSBAND: 'Husband',
  SON: 'Son',
  DAUGHTER: 'Daughter',
  FATHER: 'Father',
  MOTHER: 'Mother',
  BROTHER: 'Brother',
  SISTER: 'Sister',
}
const relLabel = (r: string) => RELATION_LABEL[r] ?? r.replace('_', ' ').toLowerCase()

const STATUS: Record<string, { l: string; c: string }> = {
  INITIATED: { l: 'Opened', c: 'bg-[var(--gp-info-tint)] text-[var(--gp-info-ink)]' },
  FROZEN: { l: 'Account paused', c: 'bg-[var(--gp-warning-tint)] text-[var(--gp-warning-ink)]' },
  CALCULATED: { l: 'Shares ready', c: 'bg-[var(--gp-info-tint)] text-[var(--gp-info-ink)]' },
  EXECUTED: { l: 'Shared with heirs', c: 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)]' },
  REJECTED: { l: 'Rejected', c: 'bg-[var(--gp-danger-tint)] text-[var(--gp-danger-ink)]' },
}
const CaseStatus = ({ s }: { s: string }) => {
  const m = STATUS[s] ?? { l: s.toLowerCase(), c: 'bg-inset text-muted' }
  return <span className={clsx('inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold', m.c)}>{m.l}</span>
}

const PROCESS = [
  { t: 'Upload documents', d: 'NADRA death certificate and Family Registration Certificate (FRC).', chain: false, I: FileCheck2 },
  { t: 'Account is paused', d: 'The investor’s wallet is frozen so no gold can be moved, sold or sent.', chain: true, I: PauseCircle },
  { t: 'Enter the heirs', d: 'The system works out each heir’s share using the fixed Islamic shares.', chain: false, I: Users },
  { t: 'Gold is shared', d: 'Every heir receives their grams in one transaction with a public receipt.', chain: true, I: Scale },
]

function CaseProcess() {
  return (
    <Card title="How a case works" subtitle="Steps marked “Blockchain” are recorded on the Amanat chain">
      <ol className="space-y-3">
        {PROCESS.map(({ t, d, chain, I }, i) => (
          <li key={t} className="flex gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--gp-brand-tint)] text-forest">
              <I size={17} />
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-ink">
                {i + 1}. {t}
                {chain && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[10.5px] font-semibold text-[var(--gp-accent-gold-ink)] ring-1 ring-[var(--gp-accent-gold-border)]">
                    <Blocks size={11} /> Blockchain
                  </span>
                )}
              </p>
              <p className="text-[12.5px] text-muted">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-xl bg-raised p-3 text-[12px] text-muted">
        Documents stay private. Only their fingerprints are recorded on the blockchain, together with every heir’s share, and the
        contract blocks the same case from being paid twice.
      </p>
    </Card>
  )
}

function ChainRecord({ c }: { c: any }) {
  const rows = [
    { l: 'Account paused', d: 'KYC registry — wallet frozen', h: c.freeze_tx_hash },
    { l: 'Gold shared with heirs', d: 'Succession contract — shares paid', h: c.execution_tx_hash },
  ]
  return (
    <Card title="On the blockchain" subtitle="Public receipts for this case">
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.l} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              {r.h ? <CheckCircle2 size={16} className="text-ok" /> : <Clock size={16} className="text-subtle" />}
              <span>
                <span className="block text-[13px] font-semibold text-ink">{r.l}</span>
                <span className="text-[11.5px] text-subtle">{r.d}</span>
              </span>
            </span>
            {r.h ? <TxHashBadge hash={r.h} /> : <span className="text-[12px] text-subtle">Not yet</span>}
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 border-t border-line-subtle pt-3 text-[12px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-subtle">Death certificate fingerprint</dt>
          <dd><CopyableHex value={c.death_cert_hash} /></dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-subtle">FRC fingerprint</dt>
          <dd><CopyableHex value={c.frc_doc_hash} /></dd>
        </div>
      </dl>
    </Card>
  )
}

const initialTab = (): 'cases' | 'freeze' | 'rules' => {
  if (typeof window === 'undefined') return 'cases'
  const t = new URLSearchParams(window.location.search).get('tab')
  return t === 'rules' || t === 'freeze' ? t : 'cases'
}

export function Succession() {
  const role = useAuth((s) => s.user?.role)
  const cases = useGet<any[]>(CASES)
  const users = useGet<any[]>('/api/iam/users', role !== 'INVESTOR')

  const freeze = usePost('/api/succession/freeze', [CASES])
  const exec = usePost((v) => `${CASES}/${v._id}/execute`, [CASES])

  const [tab, setTab] = useState<'cases' | 'freeze' | 'rules'>(initialTab)
  const [who, setWho] = useState('')
  const [death, setDeath] = useState<File>()
  const [frc, setFrc] = useState<File>()
  const [sel, setSel] = useState<any>()
  const [heirs, setHeirs] = useState([
    { heir_name: 'Ayesha', relationship_type: 'SPOUSE_WIFE', heir_wallet: '' },
    { heir_name: 'Hamza', relationship_type: 'SON', heir_wallet: '' },
    { heir_name: 'Fatima', relationship_type: 'DAUGHTER', heir_wallet: '' },
  ])

  const investors = (users.data ?? []).filter((u: any) => u.role?.name === 'INVESTOR')
  const nameOf = (id: number) =>
    (users.data ?? []).find((u: any) => u.id === id)?.full_name ?? `Investor #${id}`

  const setHeir = (i: number, k: string, v: string) =>
    setHeirs(heirs.map((h, j) => (j === i ? { ...h, [k]: v } : h)))

  const doFreeze = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('deceased_user_id', who)
    if (death) fd.append('death_cert_file', death)
    if (frc) fd.append('frc_doc_file', frc)
    freeze.mutate(asForm(fd), {
      onSuccess: (created) => {
        setSel(created)
        setTab('cases')
      },
    })
  }

  const caseList = cases.data ?? []
  const shown = caseList.find((c: any) => c.id === sel?.id) ?? sel ?? caseList[0]
  const relKey = heirs.map((h) => h.relationship_type).join(',')
  const previewQ = useQuery({
    queryKey: ['faraid-preview', relKey],
    queryFn: () =>
      api<{ share_bps: number[] }>('/api/succession/preview', {
        method: 'POST',
        body: { relationships: heirs.map((h) => h.relationship_type) },
      }),
    enabled: role === 'SHARIAH' && heirs.length > 0,
    placeholderData: (prev) => prev,
  })
  const livePreview = useMemo(
    () =>
      heirs.map((h, i) => {
        const bps = previewQ.data?.share_bps?.[i] ?? 0
        return { name: h.heir_name || `${relLabel(h.relationship_type)} #${i + 1}`, relation: relLabel(h.relationship_type), bps, pct: Number((bps / 100).toFixed(2)) }
      }),
    [heirs, previewQ.data],
  )

  const executedPie = useMemo(() => {
    if (!shown?.heirs?.length) return []
    return shown.heirs.map((h: any) => ({
      name: h.heir_name,
      relation: relLabel(h.relationship_type),
      bps: h.share_bps,
      pct: Number((h.share_bps / 100).toFixed(2)),
      grams: n(h.allocated_grams),
    }))
  }, [shown])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shariah · وراثت"
        title="Inheritance"
        sub="When an investor passes away, pause their account and share their gold with their family using the fixed shares set by Islamic law."
        right={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'cases', label: <><FolderOpen size={14} /> Cases</> },
              ...(role === 'SHARIAH' ? [{ value: 'freeze' as const, label: <><PauseCircle size={14} /> Open a case</> }] : []),
              { value: 'rules', label: <><BookOpen size={14} /> Rules &amp; fatwa</> },
            ]}
          />
        }
      />

      {tab === 'rules' ? (
        <InheritanceGuide />
      ) : tab === 'freeze' && role === 'SHARIAH' ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Card
            title="Open a case"
            subtitle="Pauses the account so no gold can be moved until the heirs receive their shares"
            
          >
            <form onSubmit={doFreeze} className="space-y-4">
              <Select
                label="Deceased investor"
                value={who}
                onChange={(e) => setWho(e.target.value)}
                required
              >
                <option value="">Select investor…</option>
                {investors.map((u: any) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </Select>
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="NADRA death certificate"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setDeath(e.target.files?.[0])}
                  help="PDF, PNG or JPG"
                  required
                />
                <Field
                  label="Family registration certificate (FRC)"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setFrc(e.target.files?.[0])}
                  help="Lists the legal heirs"
                  required
                />
              </div>
              <p className="flex items-start gap-2 rounded-xl border border-[var(--gp-accent-gold-border)] bg-gold-soft p-3 text-[12.5px] text-[var(--gp-accent-gold-ink)]">
                <Blocks size={15} className="mt-0.5 shrink-0" />
                Opening the case pauses this investor's wallet on the blockchain straight away. It stays paused until the gold is shared.
              </p>
              <Button variant="primary" size="2xl" loading={freeze.isPending}>
                <ShieldAlert size={16} />
                {freeze.isPending ? 'Opening case…' : 'Pause account & open case'}
              </Button>
              <Result m={freeze} successTitle="Case opened — account paused" />
            </form>
          </Card>
          <CaseProcess />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          {/* Left: Visual Case Cards */}
          <div className="space-y-3">
            {caseList.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<FolderOpen size={18} />}
                  title="No cases yet"
                  sub="When an investor passes away, open a case to pause their account and share their gold with the heirs."
                  action={
                    role === 'SHARIAH' ? (
                      <Button size="md" onClick={() => setTab('freeze')}>
                        <PauseCircle size={14} /> Open a case
                      </Button>
                    ) : undefined
                  }
                />
              </Card>
            ) : (
              caseList.map((c: any) => {
                const active = shown?.id === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSel(c)}
                    className={clsx(
                      'block w-full cursor-pointer rounded-[16px] border p-4 text-left transition-all',
                      active
                        ? 'border-forest bg-[var(--gp-brand-tint-alt)] shadow-[inset_4px_0_0_var(--gp-brand-primary)]'
                        : 'border-line bg-paper hover:border-[var(--gp-border-strong)]',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-muted">Case #{c.id}</span>
                      <CaseStatus s={c.status} />
                    </div>
                    <p className="mt-2 text-sm font-extrabold text-ink">{nameOf(c.deceased_user_id)}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-muted">Gold to share</span>
                      <b className="num font-mono text-forest">{grams(c.total_estate_grams)}</b>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {/* Right: share chart + heir builder */}
          {!shown && <CaseProcess />}
          {shown && (
            <div className="space-y-5">
            <Card
              title={`Case #${shown.id} · ${nameOf(shown.deceased_user_id)}`}
              subtitle={`Gold to share: ${grams(shown.total_estate_grams)}`}
              chip={<CaseStatus s={shown.status} />}
            >
              {shown.status === 'EXECUTED' && executedPie.length > 0 ? (
                <div className="grid items-center gap-6 md:grid-cols-[220px_1fr]">
                  <div className="mx-auto h-[200px] w-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={executedPie} dataKey="bps" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={3}>
                          {executedPie.map((_: any, i: number) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: any) => `${(Number(v) / 100).toFixed(2)}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2.5">
                    {shown.heirs.map((h: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-line-subtle bg-raised/70 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          <div>
                            <b className="block text-sm font-bold text-ink">{h.heir_name}</b>
                            <span className="text-[11px] text-muted">
                              {relLabel(h.relationship_type)} ·{' '}
                              <CopyableHex value={h.heir_wallet} className="inline text-forest" />
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <b className="num block font-mono text-sm font-extrabold text-[var(--gp-success-ink)]">
                            +{grams(h.allocated_grams)}
                          </b>
                          <span className="font-mono text-[11px] text-muted">
                            {(h.share_bps / 100).toFixed(2)}% share
                          </span>
                        </div>
                      </div>
                    ))}
                    {shown.execution_tx_hash && (
                      <div className="flex items-center justify-between rounded-xl bg-[var(--gp-success-tint)] px-4 py-3 text-xs text-[var(--gp-success-ink)]">
                        <b>Distributed to all heirs in one transaction</b>
                        <TxHashBadge hash={shown.execution_tx_hash} />
                      </div>
                    )}
                  </div>
                </div>
              ) : role === 'SHARIAH' ? (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault()
                    exec.mutate({ _id: shown.id, heirs })
                  }}
                >
                  {/* Live share preview */}
                  <div className="grid items-center gap-5 rounded-2xl border border-line-subtle bg-raised p-4 md:grid-cols-[180px_1fr]">
                    <div className="mx-auto h-[160px] w-[160px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={livePreview} dataKey="bps" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3}>
                            {livePreview.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: any) => `${(Number(v) / 100).toFixed(2)}%`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-forest">
                        Share preview
                      </p>
                      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                        {livePreview.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between rounded-lg bg-paper px-3 py-1.5 text-xs border border-line-subtle">
                            <span className="flex items-center gap-2 truncate">
                              <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                              <b className="truncate text-ink">{item.name}</b>
                            </span>
                            <span className="num font-mono font-bold text-forest">{item.pct}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Heir Rows */}
                  <div className="space-y-2.5">
                    {heirs.map((h, i) => (
                      <div
                        key={i}
                        className="grid items-center gap-2 rounded-xl border border-line bg-paper p-3 md:grid-cols-[1fr_150px_1.4fr_auto]"
                      >
                        <input
                          className="h-[38px] rounded-lg border border-line px-3 text-xs text-ink"
                          placeholder="Heir name"
                          minLength={2}
                          value={h.heir_name}
                          onChange={(e) => setHeir(i, 'heir_name', e.target.value)}
                          required
                        />
                        <select
                          className="h-[38px] cursor-pointer rounded-lg border border-line bg-paper px-2 text-xs text-ink"
                          value={h.relationship_type}
                          onChange={(e) => setHeir(i, 'relationship_type', e.target.value)}
                        >
                          {REL.map((r) => (
                            <option key={r} value={r}>
                              {relLabel(r)}
                            </option>
                          ))}
                        </select>
                        <input
                          className="h-[38px] rounded-lg border border-line px-3 font-mono text-[11px] text-ink"
                          placeholder="Heir's wallet address (0x…)"
                          pattern="^0x[0-9a-fA-F]{40}$"
                          title="0x followed by 40 letters or numbers"
                          minLength={42}
                          maxLength={42}
                          value={h.heir_wallet}
                          onChange={(e) => setHeir(i, 'heir_wallet', e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => heirs.length > 1 && setHeirs(heirs.filter((_, idx) => idx !== i))}
                          disabled={heirs.length === 1}
                          aria-label="Remove heir"
                          className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-lg border border-line text-muted hover:text-bad disabled:opacity-35"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button type="button" variant="secondary" size="md" onClick={() => setHeirs([...heirs, blank()])}>
                      <Plus size={14} /> Add heir
                    </Button>
                    <Button variant="success" size="xl" loading={exec.isPending}>
                      <Scale size={15} />
                      {exec.isPending ? 'Distributing…' : 'Distribute to heirs'}
                    </Button>
                  </div>
                  <Result m={exec} successTitle="Gold shared with all heirs" />
                </form>
              ) : (
                <p className="text-sm text-muted">
                  Account is paused. Waiting for the Shariah Officer to share the gold with the heirs.
                </p>
              )}
            </Card>
            <ChainRecord c={shown} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

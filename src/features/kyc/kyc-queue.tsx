import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Search, ShieldCheck, UserRound, XCircle } from 'lucide-react'
import clsx from 'clsx'
import { useGet, usePost } from '../../queries'
import { API_BASE } from '../../lib/api'
import { useAuth } from '../../store/auth-store'
import { Button, Card, CopyableHex, EmptyState, PageHeader, Result } from '../../components/ui'
import { when } from '../../lib/formatters'

const PEND = '/api/iam/users?kyc_status=PENDING'

/** Automatic format checks a checker would otherwise do by eye. */
export function kycChecks(u: any) {
  const cnic = String(u?.cnic ?? '')
  const iban = String(u?.iban ?? '').replace(/\s/g, '').toUpperCase()
  const wallet = String(u?.wallet_address ?? '')
  return [
    { label: 'CNIC format (00000-0000000-0)', ok: /^\d{5}-\d{7}-\d$/.test(cnic) },
    { label: 'Pakistani IBAN (PK + 22 characters)', ok: /^PK\d{2}[A-Z]{4}\d{16}$/.test(iban) },
    { label: 'Valid wallet address', ok: /^0x[0-9a-fA-F]{40}$/.test(wallet) },
    { label: 'CNIC document uploaded', ok: Boolean(u?.has_kyc_document) },
  ]
}

const MANUAL = [
  'Name matches the CNIC document',
  'CNIC photo is clear and not expired',
  'Bank account belongs to the applicant',
]

const REASONS = [
  'CNIC document is unclear or missing',
  'Name does not match the CNIC',
  'Bank account is not in the applicant’s name',
  'Details are incorrect or incomplete',
]

function CnicDocument({ userId, has }: { userId: number; has: boolean }) {
  const token = useAuth((s) => s.token)
  const [url, setUrl] = useState<string | null>(null)
  const [type, setType] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!has) return
    let revoke = ''
    setUrl(null)
    setErr('')
    fetch(`${API_BASE}/api/iam/kyc/${userId}/document`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 404 ? 'Document file not found' : `Could not load document (${r.status})`)
        const blob = await r.blob()
        revoke = URL.createObjectURL(blob)
        setType(blob.type || r.headers.get('content-type') || '')
        setUrl(revoke)
      })
      .catch((e) => setErr(e.message))
    return () => {
      if (revoke) URL.revokeObjectURL(revoke)
    }
  }, [userId, has, token])

  if (!has)
    return (
      <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-bad/40 bg-[var(--gp-danger-tint-row)] text-center">
        <AlertTriangle size={20} className="text-bad" />
        <p className="mt-2 text-[13px] font-semibold text-[var(--gp-danger-ink)]">No CNIC document uploaded</p>
        <p className="text-[12px] text-muted">Reject and ask the investor to upload it.</p>
      </div>
    )
  if (err) return <p className="rounded-xl bg-[var(--gp-danger-tint)] p-4 text-[13px] text-[var(--gp-danger-ink)]">{err}</p>
  if (!url) return <div className="h-[220px] animate-pulse rounded-xl bg-inset" />
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-raised">
      {type.startsWith('image/') ? (
        <img src={url} alt="Applicant CNIC" className="max-h-[260px] w-full object-contain" />
      ) : (
        <iframe src={url} title="Applicant CNIC document" className="h-[260px] w-full" />
      )}
      <a href={url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 border-t border-line py-2 text-[12.5px] font-semibold text-forest hover:bg-paper">
        <ExternalLink size={13} /> Open full size
      </a>
    </div>
  )
}

export function KycQueue() {
  const q = useGet<any[]>(PEND)
  const review = usePost((v) => `/api/iam/kyc/${v._id}/review`, [PEND])
  const list = useMemo(() => (Array.isArray(q.data) ? q.data : []), [q.data])

  const [selId, setSelId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [ticks, setTicks] = useState<boolean[]>(MANUAL.map(() => false))
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [note, setNote] = useState('')

  const filtered = list.filter((u) =>
    [u.full_name, u.email, u.cnic].filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase()),
  )
  const sel = list.find((u) => u.id === selId) ?? filtered[0]

  useEffect(() => {
    setTicks(MANUAL.map(() => false))
    setRejecting(false)
    setNote('')
  }, [sel?.id])

  const auto = kycChecks(sel)
  const autoOk = auto.every((c) => c.ok)
  const allTicked = ticks.every(Boolean)

  const decide = (approved: boolean) => {
    if (!sel) return
    review.mutate(
      { _id: sel.id, approved, notes: approved ? 'Approved after document review' : [reason, note.trim()].filter(Boolean).join(' — ') },
      { onSuccess: () => setSelId(null) },
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compliance"
        title="KYC approvals"
        sub="Review each investor's identity and bank details. Approving lets them trade and records the approval on the blockchain."
      />

      {q.isLoading ? (
        <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
          <div className="h-64 animate-pulse rounded-2xl bg-inset" />
          <div className="h-96 animate-pulse rounded-2xl bg-inset" />
        </div>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState icon={<CheckCircle2 size={18} />} title="All caught up" sub="No investors are waiting for identity approval." />
          <div className="mt-4">
            <Result m={review} successTitle="Decision saved" />
          </div>
        </Card>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Applicants */}
          <Card noPadding className="lg:sticky lg:top-[84px]">
            <div className="border-b border-line-subtle p-3">
              <p className="px-1 pb-2 text-[12.5px] font-semibold text-ink">
                Waiting for review <span className="ml-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] text-[var(--gp-accent-gold-ink)]">{list.length}</span>
              </p>
              <label className="relative block">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email or CNIC"
                  aria-label="Search applicants"
                  className="h-9 w-full rounded-lg border border-line bg-paper pl-8 pr-3 text-[13px]"
                />
              </label>
            </div>
            <ul className="max-h-[420px] divide-y divide-line-subtle overflow-y-auto">
              {filtered.map((u) => {
                const active = sel?.id === u.id
                const ok = kycChecks(u).every((c) => c.ok)
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => setSelId(u.id)}
                      className={clsx(
                        'flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors',
                        active ? 'bg-[var(--gp-brand-tint-alt)]' : 'hover:bg-raised',
                      )}
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--gp-brand-tint)] text-forest">
                        <UserRound size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-ink">{u.full_name}</span>
                        <span className="block truncate text-[11.5px] text-subtle">{u.email}</span>
                      </span>
                      {ok ? <CheckCircle2 size={15} className="shrink-0 text-ok" /> : <AlertTriangle size={15} className="shrink-0 text-warn" />}
                    </button>
                  </li>
                )
              })}
              {filtered.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-subtle">No match</li>}
            </ul>
          </Card>

          {/* Review */}
          {sel && (
            <div className="space-y-5">
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[20px] font-bold text-ink">{sel.full_name}</h2>
                    <p className="text-[13px] text-subtle">
                      {sel.email} · registered {when(sel.created_at)}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold',
                      autoOk ? 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)]' : 'bg-[var(--gp-warning-tint)] text-[var(--gp-warning-ink)]',
                    )}
                  >
                    {autoOk ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
                    {autoOk ? 'All automatic checks passed' : 'Needs attention'}
                  </span>
                </div>

                <div className="mt-5 grid gap-5 xl:grid-cols-2">
                  <div className="space-y-4">
                    <dl className="divide-y divide-line-subtle rounded-xl border border-line">
                      {[
                        ['CNIC', <span className="font-mono">{sel.cnic ?? '—'}</span>],
                        ['Bank IBAN', <span className="font-mono">{sel.iban ?? '—'}</span>],
                        ['Wallet', <CopyableHex value={sel.wallet_address} />],
                      ].map(([k, v]) => (
                        <div key={k as string} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
                          <dt className="text-subtle">{k}</dt>
                          <dd className="min-w-0 truncate text-ink">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <ul className="space-y-2">
                      {auto.map((c) => (
                        <li key={c.label} className="flex items-center gap-2 text-[13px]">
                          {c.ok ? <CheckCircle2 size={15} className="text-ok" /> : <XCircle size={15} className="text-bad" />}
                          <span className={c.ok ? 'text-body' : 'font-semibold text-[var(--gp-danger-ink)]'}>{c.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                      <FileText size={14} /> CNIC document
                    </p>
                    <CnicDocument userId={sel.id} has={Boolean(sel.has_kyc_document)} />
                  </div>
                </div>
              </Card>

              <Card title="Your decision">
                {!rejecting ? (
                  <>
                    <p className="mb-3 text-[12.5px] text-muted">Confirm each check after looking at the document:</p>
                    <ul className="space-y-2">
                      {MANUAL.map((m, i) => (
                        <li key={m}>
                          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 text-[13px] hover:bg-raised">
                            <input
                              type="checkbox"
                              checked={ticks[i]}
                              onChange={() => setTicks(ticks.map((t, j) => (j === i ? !t : t)))}
                              className="h-4 w-4 accent-[#0B2545]"
                            />
                            <span className="text-ink">{m}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <Button variant="success" size="lg" loading={review.isPending} disabled={!allTicked || !autoOk} onClick={() => decide(true)}>
                        <CheckCircle2 size={15} /> Approve investor
                      </Button>
                      <Button variant="danger" size="lg" disabled={review.isPending} onClick={() => setRejecting(true)}>
                        <XCircle size={15} /> Reject
                      </Button>
                    </div>
                    {(!allTicked || !autoOk) && (
                      <p className="mt-2 text-[12px] text-subtle">
                        {autoOk ? 'Tick all three checks to approve.' : 'Automatic checks failed — this application should be rejected.'}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <label className="grid gap-1.5">
                      <span className="text-[12.5px] font-medium text-body">Reason (shown to the investor)</span>
                      <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-[42px] rounded-[10px] border border-line-strong bg-paper px-3 text-[13.5px]">
                        {REASONS.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-[12.5px] font-medium text-body">Note (optional)</span>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="rounded-[10px] border border-line-strong bg-paper px-3 py-2 text-[13.5px]" />
                    </label>
                    <div className="flex gap-2.5">
                      <Button variant="danger" size="lg" loading={review.isPending} onClick={() => decide(false)}>
                        Confirm rejection
                      </Button>
                      <Button variant="ghost" size="lg" onClick={() => setRejecting(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
                <div className="mt-4">
                  <Result m={review} successTitle="Decision saved" />
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

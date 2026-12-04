import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Award,
  CheckCircle2,
  FileCheck2,
  Layers,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react'
import clsx from 'clsx'
import { useGet, usePost, asForm } from '../../queries'
import {
  Button,
  Card,
  Chip,
  Field,
  PageHeader,
  ProgressBar,
  Result,
  Select,
  Tag,
  TxHashBadge,
} from '../../components/ui'
import { grams, n, shortHash, when } from '../../lib/formatters'
import { sha256File } from '../../lib/sha256'

export const BARS = '/api/custody/bars'

/**
 * Screen 1 (/app/vault/new-bar): Registration Form + Live 3D-Styled Bullion Certificate Preview
 */
export function NewBar() {
  const lk = useGet('/api/lookups/master').data
  const submit = usePost(BARS, [BARS])

  const [f, setF] = useState({
    serial: '',
    vault: '',
    refiner: '',
    purity: '',
    gross: '',
    fine: '',
    enc: false,
  })
  const [file, setFile] = useState<File>()
  const [hash, setHash] = useState('')

  const set = (k: string) => (e: React.ChangeEvent<any>) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const selectedVault = lk?.vaults?.find((v: any) => String(v.id) === String(f.vault))
  const selectedRefiner = lk?.refiners?.find((r: any) => String(r.id) === String(f.refiner))
  const selectedPurity = lk?.purities?.find((p: any) => String(p.id) === String(f.purity))

  const computedFine =
    selectedPurity && Number(f.gross) > 0
      ? ((Number(f.gross) * Number(selectedPurity.fineness_bps)) / 10000).toFixed(4)
      : ''

  const previewFine = f.fine || computedFine || '0.0000'

  const go = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('serial_number', f.serial)
    fd.append('vault_id', f.vault)
    fd.append('refiner_id', f.refiner)
    fd.append('purity_id', f.purity)
    fd.append('gross_weight_grams', f.gross)
    if (f.fine) fd.append('declared_fine_weight_grams', f.fine)
    fd.append('is_encumbered', String(f.enc))
    if (file) fd.append('assay_file', file)
    submit.mutate(asForm(fd), {
      onSuccess: () => {
        setF({ serial: '', vault: '', refiner: '', purity: '', gross: '', fine: '', enc: false })
        setFile(undefined)
        setHash('')
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vault intake"
        title="Register a gold bar"
        sub="Enter the bar's details and attach its assay certificate. A compliance checker will verify it before it can be used."
        right={
          <Link
            to="/app/vault/inventory"
            className="inline-flex h-[40px] items-center gap-2 rounded-lg border border-line bg-paper px-4 text-xs font-bold text-forest hover:bg-raised"
          >
            <Layers size={14} /> Open Vault Rack Gallery
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card
          title="Bar details"
          subtitle="Needs a second person to verify before it enters the vault"
          
        >
          <form onSubmit={go} className="space-y-4">
            <Field
              label="Serial number (stamped on bar)"
              value={f.serial}
              onChange={set('serial')}
              placeholder="PK-KHI-2026-101"
              required
            />
            <Select label="Vault" value={f.vault} onChange={set('vault')} required>
              <option value="">Select vault…</option>
              {lk?.vaults?.map((v: any) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Refiner" value={f.refiner} onChange={set('refiner')} required>
                <option value="">Select…</option>
                {lk?.refiners?.map((v: any) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
              <Select label="Purity" value={f.purity} onChange={set('purity')} required>
                <option value="">Select…</option>
                {lk?.purities?.map((v: any) => (
                  <option key={v.id} value={v.id} disabled={!v.is_mintable}>
                    {v.code} · {v.karat}
                    {v.is_mintable ? '' : ' (ineligible)'}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Gross weight (g)"
                type="number"
                step="0.0001"
                min="0.0001"
                placeholder="1000.00"
                value={f.gross}
                onChange={set('gross')}
                required
              />
              <Field
                label="Pure gold weight (g, optional)"
                type="number"
                step="0.0001"
                placeholder={computedFine || 'Auto-calculated'}
                value={f.fine}
                onChange={set('fine')}
                help={computedFine ? `Calculated: ${computedFine} g` : undefined}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line-subtle bg-raised px-3.5 py-2.5 text-xs font-medium text-body">
              <input type="checkbox" checked={f.enc} onChange={set('enc')} className="h-4 w-4 accent-forest" />
              <span>This bar is pledged elsewhere (it will be rejected)</span>
            </label>

            <div className="rounded-xl border border-dashed border-[var(--gp-border-strong)] bg-raised p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-ink">
                <FileCheck2 size={15} className="text-forest" />
                <span>Assay certificate (PDF)</span>
              </div>
              <input
                type="file"
                accept="application/pdf"
                required
                aria-label="Assay certificate (PDF)"
                onChange={async (e) => {
                  const x = e.target.files?.[0]
                  setFile(x)
                  setHash(x ? await sha256File(x) : '')
                }}
                className="mt-2.5 block w-full cursor-pointer text-xs text-ink file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-forest file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-gold"
              />
            </div>

            <Button size="2xl" loading={submit.isPending}>
              <UploadCloud size={16} />
              {submit.isPending ? 'Submitting…' : 'Submit for verification'}
            </Button>
            <Result m={submit} successTitle="Bar submitted for verification" />
          </form>
        </Card>

        {/* Right: Live Interactive 24K Bullion Custody Certificate Preview */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="gp-hero-tile gp-hero-glow relative overflow-hidden rounded-[22px] p-6">
            <div className="flex items-center justify-between border-b border-white/12 pb-4">
              <div className="flex items-center gap-2">
                <Award size={18} className="text-gold" />
                <span className="text-xs font-bold uppercase tracking-[0.09em] text-gold">
                  Certificate preview
                </span>
              </div>
              <Chip solid>{selectedPurity ? selectedPurity.karat : '24K 999.9'}</Chip>
            </div>

            {/* Metallic Stamped Ingot Visual */}
            <div className="my-5 rounded-2xl border border-gold/40 bg-gradient-to-br from-[#F6D379] via-[#E8AE36] to-[#B87F18] p-5 text-ink shadow-inner">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink/75">
                <span>{selectedRefiner?.name ?? 'LBMA Accredited Refiner'}</span>
                <span>FINE GOLD · {selectedPurity?.code ?? '999.9'}</span>
              </div>
              <p className="mt-3 font-mono text-xl font-extrabold tracking-wider text-ink">
                {f.serial ? f.serial.toUpperCase() : 'PK-XXX-2026-000'}
              </p>
              <div className="mt-3 flex items-end justify-between border-t border-ink/15 pt-2.5">
                <div>
                  <span className="block text-[9.5px] font-bold uppercase text-ink/70">Pure gold</span>
                  <b className="num font-mono text-lg font-extrabold text-ink">
                    {grams(previewFine)}
                  </b>
                </div>
                <span className="rounded bg-ink/12 px-2 py-0.5 font-mono text-[10px] font-bold">
                  {selectedVault ? selectedVault.city.toUpperCase() : 'VAULT'}
                </span>
              </div>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--gp-brand-on-dark)]">Vault</dt>
                <dd className="font-semibold text-white">{selectedVault?.name ?? 'Pending selection'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--gp-brand-on-dark)]">Gross Weight</dt>
                <dd className="num font-mono text-white">{f.gross ? grams(f.gross) : '0.00 g'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--gp-brand-on-dark)]">Pledged</dt>
                <dd className={clsx('font-bold', f.enc ? 'text-[#F6A69B]' : 'text-[#8CE0B8]')}>
                  {f.enc ? 'ENCUMBERED (Blocked)' : 'UNENCUMBERED (Clean)'}
                </dd>
              </div>
              <div className="border-t border-white/12 pt-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-gold">
                  Certificate fingerprint
                </dt>
                <dd className="mt-1 break-all font-mono text-[11px] text-white/90">
                  {hash || 'Attach the certificate to generate its fingerprint…'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Screen 2 (/app/vault/inventory): Dedicated Visual Vault Bullion Rack Gallery (No plain table!)
 */
export function VaultInventory() {
  const list = useGet<any[]>(BARS)
  const [statusFilter, setStatusFilter] = useState('ALL')

  const bars = list.data ?? []
  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return bars
    return bars.filter((b) => b.status === statusFilter)
  }, [bars, statusFilter])

  const totalFine = bars
    .filter((b) => b.status === 'VERIFIED' || b.status === 'MINTED')
    .reduce((acc, b) => acc + n(b.fine_weight_grams), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vault"
        title="Gold bar registry"
        sub="Every physical gold bar held in Amanat vaults, with its verification status."
        right={<Chip solid>{grams(totalFine)} Verified Fine</Chip>}
      />

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'VERIFIED', 'MINTED', 'PENDING_VERIFICATION', 'REJECTED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={clsx(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
              statusFilter === st
                ? 'border-forest bg-forest text-white'
                : 'border-line bg-paper text-muted hover:text-ink',
            )}
          >
            {st.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      {/* Visual Bullion Ingot Cards Grid */}
      {list.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-inset/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <p className="py-8 text-center text-sm text-muted">
            No bars match this filter.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b: any) => {
            const isVerifiedOrMinted = b.status === 'VERIFIED' || b.status === 'MINTED'
            return (
              <div
                key={b.id}
                className="flex flex-col justify-between overflow-hidden rounded-[18px] border border-line bg-paper shadow-[var(--gp-shadow-hover)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--gp-shadow-raised)]"
              >
                {/* Metallic Accent Top Strip */}
                <div
                  className={clsx(
                    'flex items-center justify-between px-5 py-3.5',
                    isVerifiedOrMinted
                      ? 'bg-forest-deep text-white'
                      : 'border-b border-line-subtle bg-raised text-ink',
                  )}
                >
                  <span className="font-mono text-xs font-extrabold tracking-wide">
                    {b.serial_number}
                  </span>
                  <Tag v={b.status} />
                </div>

                <div className="space-y-3 p-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted">Pure gold</span>
                    <b className="num font-mono text-xl font-extrabold text-forest">
                      {grams(b.fine_weight_grams)}
                    </b>
                  </div>
                  <div className="flex justify-between text-xs text-muted">
                    <span>Gross Weight</span>
                    <span className="num font-mono text-ink">{grams(b.gross_weight_grams)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted">
                    <span>Certificate</span>
                    <span className="font-mono text-ink">{shortHash(b.assay_doc_hash)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-line-subtle bg-raised px-5 py-3 text-xs">
                  <span className="font-mono text-[11px] text-muted">{when(b.created_at)}</span>
                  {b.tx_hash ? (
                    <TxHashBadge hash={b.tx_hash} />
                  ) : (
                    <span className="text-[11px] font-semibold text-muted">Not yet recorded</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

const CHECKS = [
  'Serial number matches the bar and certificate',
  'Weights match the refiner certificate',
  'Purity is investment grade (995 or higher)',
  'Refiner and vault receipt are valid',
  'Certificate file has not been altered',
]

/**
 * Screen 3 (/app/vault/checker-queue): Selectable Inspection Cards + Checker Seal Workbench
 */
export function CheckerQueue() {
  const list = useGet<any[]>(BARS)
  const [sel, setSel] = useState<any>()
  const [ok, setOk] = useState(CHECKS.map(() => false))
  const [notes, setNotes] = useState('')

  const verify = usePost((v) => `${BARS}/${v._id}/verify`, [BARS])
  const pending = (list.data ?? []).filter((b: any) => b.status === 'PENDING_VERIFICATION')
  const passedCount = ok.filter(Boolean).length

  const done = () => {
    setSel(undefined)
    setOk(CHECKS.map(() => false))
    setNotes('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compliance"
        title="Verify gold bars"
        sub="Pick a bar, tick off each check, then approve or reject it."
        right={<Chip>{pending.length} Pending Inspection</Chip>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Selectable Pending Bar Cards */}
        <div className="space-y-3">
          {pending.length === 0 ? (
            <Card>
              <div className="py-8 text-center">
                <CheckCircle2 size={28} className="mx-auto text-ok" />
                <p className="mt-2 text-sm font-bold text-ink">All caught up</p>
                <p className="mt-1 text-xs text-muted">
                  There are no bars waiting for verification.
                </p>
              </div>
            </Card>
          ) : (
            pending.map((r: any) => {
              const active = sel?.id === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSel(r)
                    setOk(CHECKS.map(() => false))
                  }}
                  className={clsx(
                    'block w-full cursor-pointer rounded-[16px] border p-5 text-left transition-all',
                    active
                      ? 'border-forest bg-[var(--gp-brand-tint-alt)] shadow-[inset_4px_0_0_var(--gp-brand-primary)]'
                      : 'border-line bg-paper hover:border-[var(--gp-border-strong)] hover:shadow-[var(--gp-shadow-hover)]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="font-mono text-sm font-extrabold text-ink">{r.serial_number}</b>
                    <Tag v={r.status} />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-xs text-muted">Gross: {grams(r.gross_weight_grams)}</span>
                    <b className="num font-mono text-base font-extrabold text-forest">
                      {grams(r.fine_weight_grams)} fine
                    </b>
                  </div>
                  <p className="mt-2 truncate font-mono text-[11px] text-muted">
                    Fingerprint: {r.assay_doc_hash}
                  </p>
                </button>
              )
            })
          )}
        </div>

        {/* Right: Attestation Workbench */}
        {sel ? (
          <Card
            title={`Inspecting ${sel.serial_number}`}
            subtitle={`Registered ${when(sel.created_at)}`}
            
          >
            <div className="space-y-4">
              <div className="gp-dark-canvas !p-4 text-xs">
                <div className="flex justify-between">
                  <span>Pure gold</span>
                  <b className="font-mono text-gold">{grams(sel.fine_weight_grams)}</b>
                </div>
                <div className="mt-2 border-t border-white/10 pt-2">
                  <span className="block text-[10px] uppercase tracking-wider text-[var(--gp-brand-on-dark)]">
                    Certificate fingerprint
                  </span>
                  <span className="mt-0.5 block break-all font-mono text-[11px] text-white">
                    {sel.assay_doc_hash}
                  </span>
                </div>
              </div>

              <ProgressBar
                value={(passedCount / CHECKS.length) * 100}
                label="Checks completed"
                rightLabel={`${passedCount}/${CHECKS.length}`}
              />

              <ul className="space-y-2">
                {CHECKS.map((c, i) => (
                  <li key={c}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line-subtle bg-raised/60 px-3.5 py-2.5 text-[13px] transition-colors hover:bg-paper">
                      <input
                        type="checkbox"
                        checked={ok[i]}
                        onChange={() => setOk(ok.map((x, j) => (j === i ? !x : x)))}
                        className="h-4 w-4 accent-forest"
                      />
                      <span className="font-medium text-ink">{c}</span>
                    </label>
                  </li>
                ))}
              </ul>

              <Field
                label="Notes"
                placeholder="e.g. Seal and certificate checked"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="success"
                  size="xl"
                  disabled={!ok.every(Boolean)}
                  loading={verify.isPending}
                  onClick={() =>
                    verify.mutate(
                      { _id: sel.id, approved: true, notes: notes || null },
                      { onSuccess: done },
                    )
                  }
                >
                  <ShieldCheck size={16} /> Approve
                </Button>
                <Button
                  variant="danger"
                  size="xl"
                  disabled={!notes || verify.isPending}
                  onClick={() =>
                    verify.mutate({ _id: sel.id, approved: false, notes }, { onSuccess: done })
                  }
                >
                  Reject Bar
                </Button>
              </div>
              <Result m={verify} successTitle="Decision saved" />
            </div>
          </Card>
        ) : (
          <Card title="Select a bar" subtitle="Choose a bar from the list to start">
            <p className="text-sm text-muted">
              For safety, the person who registered a bar can never approve it themselves.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { CheckCircle2, KeyRound, ShieldCheck, UserCheck } from 'lucide-react'
import { useGet, usePost, asForm } from '../../queries'
import {
  Button,
  Card,
  Chip,
  CopyableHex,
  Field,
  PageHeader,
  ProgressBar,
  Result,
  StepList,
  Tag,
  TxHashBadge,
} from '../../components/ui'

export function MyKyc() {
  const me = useGet('/api/iam/me')
  const submit = usePost('/api/iam/kyc/submit', ['/api/iam/me'])
  const [f, setF] = useState({ cnic: '', iban: '', wallet: '' })
  const [file, setFile] = useState<File>()

  const status = String(me.data?.kyc_status ?? 'NOT_SUBMITTED')
  const progress = status === 'APPROVED' ? 100 : status === 'PENDING' ? 66 : 25

  const go = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('cnic', f.cnic)
    fd.append('iban', f.iban)
    fd.append('wallet_address', f.wallet)
    if (file) fd.append('kyc_file', file)
    submit.mutate(asForm(fd))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your account"
        title="Identity verification"
        sub="We need your CNIC, a bank account for payouts and a wallet address. Once approved you can buy, send and cash out gold."
        right={<Tag v={status} />}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-5">
          {/* Smart-Card Digital Identity Pass */}
          <div className="gp-hero-tile gp-hero-glow rounded-[20px] p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
                <ShieldCheck size={15} /> Amanat ID card
              </span>
              <Tag v={status} />
            </div>

            <p className="mt-4 text-lg font-extrabold text-white">{me.data?.full_name ?? 'Investor'}</p>
            <p className="font-mono text-xs text-[var(--gp-brand-on-dark)]">{me.data?.email}</p>

            <div className="mt-4 space-y-3 rounded-xl border border-white/12 bg-black/20 p-4 text-xs">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--gp-brand-on-dark)]">
                  Wallet address
                </span>
                <div className="mt-1">
                  <CopyableHex value={me.data?.wallet_address || f.wallet || null} full className="text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--gp-brand-on-dark)]">
                    CNIC
                  </span>
                  <span className="mt-0.5 block font-mono text-white">{me.data?.cnic || f.cnic || '—'}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--gp-brand-on-dark)]">
                    Bank IBAN
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-white">
                    {me.data?.iban || f.iban || '—'}
                  </span>
                </div>
              </div>
              {me.data?.kyc_tx_hash && (
                <div className="border-t border-white/10 pt-3">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gold">
                    Approval receipt
                  </span>
                  <TxHashBadge hash={me.data.kyc_tx_hash} />
                </div>
              )}
            </div>
          </div>

          <Card title="Verification progress">
            <ProgressBar
              value={progress}
              label="Progress"
              rightLabel={`${progress}%`}
              className="mb-4"
            />
            <StepList
              steps={[
                { title: 'Submit your details', state: status === 'NOT_SUBMITTED' ? 'active' : 'done' },
                { title: 'Compliance team reviews them', state: status === 'APPROVED' ? 'done' : status === 'PENDING' ? 'active' : 'pending' },
                { title: 'Account approved for trading', state: status === 'APPROVED' ? 'done' : 'pending' },
              ]}
            />
          </Card>
        </div>

        <Card
          title="Your details"
          subtitle="Submitting sends your details to our compliance team for review"
          chip={<Chip>Encrypted</Chip>}
        >
          <form onSubmit={go} className="space-y-4">
            <Field
              label="CNIC number"
              placeholder="42101-1234567-1"
              value={f.cnic}
              onChange={(e) => setF({ ...f, cnic: e.target.value })}
              required
            />
            <Field
              label="Bank IBAN (for payouts)"
              placeholder="PK36MEZN0000001122334455"
              value={f.iban}
              onChange={(e) => setF({ ...f, iban: e.target.value })}
              minLength={10}
              required
            />
            <Field
              label="Wallet address"
              placeholder="0x… (42 characters)"
              value={f.wallet}
              onChange={(e) => setF({ ...f, wallet: e.target.value.trim() })}
              pattern="^0x[0-9a-fA-F]{40}$"
              title="A wallet address starts with 0x followed by 40 letters or numbers"
              minLength={42}
              maxLength={42}
              help="Your own wallet address. Gold you buy is recorded to it."
              required
            />

            <Field
              label="CNIC photo or scan"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0])}
              help="Front of your CNIC — PDF, PNG or JPG."
              required
            />

            <Button size="2xl" loading={submit.isPending}>
              <KeyRound size={15} />
              {submit.isPending ? 'Submitting…' : 'Submit for verification'}
            </Button>
            <Result m={submit} successTitle="Submitted — we'll review your details shortly" />
          </form>
        </Card>
      </div>
    </div>
  )
}

export { KycQueue } from './kyc-queue'

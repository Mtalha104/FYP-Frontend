import { useState } from 'react'
import { CheckCircle2, Clock, Flame, Info, Landmark, ReceiptText, XCircle } from 'lucide-react'
import clsx from 'clsx'
import { useGet, usePost } from '../../queries'
import { useAuth } from '../../store/auth-store'
import { Button, Card, Chip, EmptyState, Field, KpiTile, PageHeader, Pager, Result, Segmented, Select, TxHashBadge } from '../../components/ui'
import { grams, n, pkr, when } from '../../lib/formatters'

const LIST = '/api/settlement/redemptions'
const PAGE = 6
type Filter = 'all' | 'pending' | 'paid'

const isPaid = (r: any) => r.status === 'CLEARED'
const isPending = (r: any) => r.status === 'BURNED_ON_CHAIN' || r.status === 'REQUESTED'

function Status({ s }: { s: string }) {
  const map: Record<string, { l: string; c: string; I: typeof Clock }> = {
    CLEARED: { l: 'Paid', c: 'bg-[var(--gp-success-tint)] text-[var(--gp-success-ink)]', I: CheckCircle2 },
    BURNED_ON_CHAIN: { l: 'Payment in progress', c: 'bg-[var(--gp-warning-tint)] text-[var(--gp-warning-ink)]', I: Clock },
    REQUESTED: { l: 'Requested', c: 'bg-[var(--gp-info-tint)] text-[var(--gp-info-ink)]', I: Clock },
    FAILED: { l: 'Failed', c: 'bg-[var(--gp-danger-tint)] text-[var(--gp-danger-ink)]', I: XCircle },
    CANCELLED: { l: 'Cancelled', c: 'bg-inset text-muted', I: XCircle },
  }
  const m = map[s] ?? { l: s.replaceAll('_', ' ').toLowerCase(), c: 'bg-inset text-muted', I: Clock }
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold', m.c)}>
      <m.I size={12} /> {m.l}
    </span>
  )
}

/** Three-step tracker an investor can read at a glance. */
function PayoutTracker({ r }: { r: any }) {
  const paid = isPaid(r)
  const failed = r.status === 'FAILED' || r.status === 'CANCELLED'
  const steps = [
    { l: 'Gold sold', done: true },
    { l: 'Bank transfer', done: paid, active: !paid && !failed },
    { l: 'Paid', done: paid },
  ]
  return (
    <div className="min-w-[190px]">
      <div className="flex items-center gap-1">
        {steps.map((st, i) => (
          <div key={st.l} className="flex flex-1 items-center gap-1">
            <span
              className={clsx(
                'h-2 w-2 shrink-0 rounded-full',
                st.done ? 'bg-ok' : st.active ? 'animate-pulse bg-warn' : failed ? 'bg-bad' : 'bg-line-strong',
              )}
            />
            {i < steps.length - 1 && <span className={clsx('h-0.5 flex-1 rounded', st.done ? 'bg-ok/60' : 'bg-line')} />}
          </div>
        ))}
      </div>
      <p className={clsx('mt-1.5 text-[12px] font-semibold', paid ? 'text-ok' : failed ? 'text-bad' : 'text-[var(--gp-warning-ink)]')}>
        {paid ? `Paid ${when(r.cleared_at)}` : failed ? 'Payout failed — contact support' : 'Sending to your bank…'}
      </p>
    </div>
  )
}

export function Settlement() {
  const role = useAuth((s) => s.user?.role)
  const isInvestor = role === 'INVESTOR'
  const isTreasury = role === 'TREASURY'
  const list = useGet<any[]>(LIST, true, 20_000)
  const lk = useGet('/api/lookups/master').data
  const portQ = useGet('/api/portfolio/me', isInvestor)

  const redeem = usePost('/api/settlement/redeem', [LIST, '/api/portfolio/me'])
  const clear = usePost((v) => `${LIST}/${v._id}/clear`, [LIST])

  const [g, setG] = useState('')
  const [bank, setBank] = useState('')
  const [refs, setRefs] = useState<Record<number, string>>({})
  const [filter, setFilter] = useState<Filter>(isTreasury ? 'pending' : 'all')
  const [page, setPage] = useState(0)

  const rate = n(lk?.current_gold_rate?.pkr_per_gram)
  const gross = n(g) * rate
  const fee = gross > 0 ? Math.max(Math.round(gross * 0.005 * 100) / 100, 100) : 0
  const net = Math.max(0, gross - fee)
  const avail = n(portQ.data?.igld_balance_grams)
  const over = isInvestor && n(g) > avail + 1e-9
  const tooSmall = n(g) > 0 && net <= 0

  const vouchers: any[] = Array.isArray(list.data) ? list.data : []
  const pending = vouchers.filter(isPending)
  const paid = vouchers.filter(isPaid)
  const rows = filter === 'pending' ? pending : filter === 'paid' ? paid : vouchers
  const pageCount = Math.ceil(rows.length / PAGE)
  const visible = rows.slice(page * PAGE, page * PAGE + PAGE)
  const bankName = (code: string) => lk?.banks?.find((b: any) => b.code === code)?.name ?? code

  const history = (
    <Card noPadding>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle px-5 py-4 sm:px-6">
        <h3 className="font-display text-[15px] font-bold text-ink">{isInvestor ? 'Your cash-outs' : 'Payout vouchers'}</h3>
        <Segmented
          value={filter}
          onChange={(f) => {
            setFilter(f)
            setPage(0)
          }}
          options={[
            { value: 'all', label: 'All', count: vouchers.length },
            { value: 'pending', label: 'In progress', count: pending.length },
            { value: 'paid', label: 'Paid', count: paid.length },
          ]}
        />
      </div>

      {isInvestor && pending.length > 0 && (
        <div className="flex items-start gap-2.5 border-b border-line-subtle bg-[var(--gp-warning-tint)]/60 px-5 py-3 text-[12.5px] text-[var(--gp-warning-ink)] sm:px-6">
          <Info size={15} className="mt-0.5 shrink-0" />
          <span>
            Your gold for {pending.length === 1 ? 'this cash-out has' : `these ${pending.length} cash-outs has`} been sold. As soon as the
            blockchain confirms the sale, the money is sent to your bank automatically. If your bank rejects the transfer, Amanat Treasury
            follows up. This list updates on its own.
          </span>
        </div>
      )}

      {list.isLoading ? (
        <div className="space-y-2 p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-lg bg-inset" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<ReceiptText size={18} />}
            title={filter === 'pending' ? 'Nothing waiting to be paid' : 'No cash-outs yet'}
            sub={isInvestor ? 'When you cash out, the payment and its status appear here.' : 'Investor cash-out requests appear here.'}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="whitespace-nowrap bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
              <tr>
                <th className="px-5 py-2.5 sm:px-6">Voucher</th>
                <th className="px-3 py-2.5 text-right">Gold sold</th>
                <th className="px-3 py-2.5 text-right">{isInvestor ? 'You receive' : 'Pay out'}</th>
                {!isInvestor && <th className="hidden px-3 py-2.5 lg:table-cell">Bank</th>}
                <th className="px-3 py-2.5">Status</th>
                {!isInvestor && <th className="px-5 py-2.5 text-right sm:px-6">{isTreasury ? 'Action' : 'Receipt'}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {visible.map((r) => {
                const refVal = refs[r.id] ?? ''
                return (
                  <tr key={r.id} className="align-middle hover:bg-raised/60">
                    <td className="px-5 py-2.5 sm:px-6">
                      <p className="whitespace-nowrap font-mono text-[12px] font-semibold text-ink">{r.voucher_number}</p>
                      <p className="whitespace-nowrap text-[11.5px] text-subtle">
                        {when(r.created_at)}
                        {isInvestor && <> · {r.bank_code} •••• {String(r.iban ?? '').slice(-4)}</>}
                      </p>
                    </td>
                    <td className="num whitespace-nowrap px-3 py-2.5 text-right text-ink">{grams(r.grams_redeemed)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <p className="num font-semibold text-ink">{pkr(r.net_pkr_payout)}</p>
                      <p className="num text-[11px] text-subtle">fee {pkr(r.fee_pkr)}</p>
                    </td>
                    {!isInvestor && (
                      <td className="hidden px-3 py-2.5 lg:table-cell">
                        <p className="whitespace-nowrap text-ink">{bankName(r.bank_code)}</p>
                        <p className="font-mono text-[11px] text-subtle">•••• {String(r.iban ?? '').slice(-4)}</p>
                      </td>
                    )}
                    <td className="px-3 py-2.5">
                      {isInvestor ? <PayoutTracker r={r} /> : <Status s={r.status} />}
                      {r.clearing_reference && <p className="mt-0.5 whitespace-nowrap font-mono text-[10.5px] text-subtle">ref {r.clearing_reference}</p>}
                      {isInvestor && r.burn_tx_hash && (
                        <div className="mt-1">
                          <TxHashBadge hash={r.burn_tx_hash} />
                        </div>
                      )}
                    </td>
                    {!isInvestor && <td className="px-5 py-2.5 text-right sm:px-6">
                      {isTreasury && !isPaid(r) ? (
                        <div className="flex justify-end gap-1.5">
                          <input
                            className="h-8 w-[150px] rounded-lg border border-line-strong bg-paper px-2.5 font-mono text-[12px] text-ink"
                            placeholder="Bank transfer ref"
                            aria-label={`Bank transfer reference for ${r.voucher_number}`}
                            value={refVal}
                            onChange={(e) => setRefs({ ...refs, [r.id]: e.target.value })}
                          />
                          <Button
                            variant="success"
                            size="sm"
                            disabled={refVal.trim().length < 4}
                            loading={clear.isPending && clear.variables?._id === r.id}
                            onClick={() => clear.mutate({ _id: r.id, clearing_reference: refVal.trim() })}
                          >
                            Mark paid
                          </Button>
                        </div>
                      ) : r.burn_tx_hash ? (
                        <TxHashBadge hash={r.burn_tx_hash} />
                      ) : (
                        '—'
                      )}
                    </td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pageCount={pageCount} total={rows.length} onPage={setPage} label="vouchers" />
      {isTreasury && (
        <div className="px-5 pb-4 sm:px-6">
          <Result m={clear} successTitle="Marked as paid" />
        </div>
      )}
    </Card>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isInvestor ? 'Cash out' : 'Treasury'}
        title={isInvestor ? 'Cash out to your bank' : 'Bank settlements'}
        sub={
          isInvestor
            ? "Sell some or all of your gold at today's price. The money is paid to your registered bank account."
            : 'Cash-outs are paid to the bank automatically once the blockchain confirms the sale. Anything the bank rejects lands here to resolve by hand.'
        }
      />

      {isInvestor ? (
        <div className="grid items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
          <Card title="New cash-out" chip={<Chip>0.5% fee</Chip>} className="lg:sticky lg:top-[84px]">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                redeem.mutate({ grams: Number(g), bank_code: bank }, { onSuccess: () => setG('') })
              }}
            >
              <Field
                label="Grams to cash out"
                type="number"
                step="0.0001"
                min="0.0001"
                placeholder="1.0000"
                value={g}
                onChange={(e) => setG(e.target.value)}
                error={over ? 'More than your balance' : tooSmall ? 'Too small — the minimum fee is Rs. 100' : undefined}
                help={
                  <span className="flex items-center justify-between">
                    <span>Available: {grams(avail)}</span>
                    {avail > 0 && (
                      <button type="button" onClick={() => setG(String(avail))} className="cursor-pointer font-semibold text-forest hover:underline">
                        Use all
                      </button>
                    )}
                  </span>
                }
                required
              />
              <Select label="Bank" value={bank} onChange={(e) => setBank(e.target.value)} required>
                <option value="">Select bank…</option>
                {lk?.banks?.map((b: any) => (
                  <option key={b.id} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </Select>

              <dl className="space-y-1.5 rounded-xl bg-raised p-4 text-[12.5px]">
                <div className="flex justify-between">
                  <dt className="text-muted">Today's price</dt>
                  <dd className="num text-ink">{pkr(rate)} / g</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Value</dt>
                  <dd className="num text-ink">{pkr(gross)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Fee (0.5%, min Rs. 100)</dt>
                  <dd className="num text-muted">− {pkr(fee)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-[14px]">
                  <dt className="font-semibold text-ink">You receive</dt>
                  <dd className="num font-bold text-ok">{pkr(net)}</dd>
                </div>
              </dl>

              <Button size="2xl" loading={redeem.isPending} disabled={over || tooSmall || n(g) <= 0}>
                <Flame size={15} />
                {redeem.isPending ? 'Processing…' : n(g) > 0 ? `Cash out ${pkr(net)}` : 'Cash out'}
              </Button>
              <Result m={redeem} successTitle="Cash-out requested — payment is on its way" />
            </form>
          </Card>
          {history}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiTile
              label="Waiting to be paid"
              value={String(pending.length)}
              hint={pkr(pending.reduce((a, r) => a + n(r.net_pkr_payout), 0))}
              icon={<Clock size={17} />}
              tone={pending.length ? 'amber' : 'green'}
            />
            <KpiTile label="Paid out" value={String(paid.length)} hint={pkr(paid.reduce((a, r) => a + n(r.net_pkr_payout), 0))} icon={<CheckCircle2 size={17} />} tone="green" />
            <KpiTile
              label="Gold cashed out"
              value={grams(vouchers.reduce((a, r) => a + n(r.grams_redeemed), 0))}
              hint="Tokens burned on the blockchain"
              icon={<Landmark size={17} />}
            />
          </div>
          {history}
        </>
      )}
    </div>
  )
}

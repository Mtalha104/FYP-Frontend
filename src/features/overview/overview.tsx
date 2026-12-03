import { ShieldCheck } from 'lucide-react'
import { useGet, KPIS } from '../../queries'
import { KpiTile, PageHeader, TxHashBadge } from '../../components/ui'
import { grams, pkr, n, when } from '../../lib/formatters'

export function Overview() {
  const { data: k, isLoading, error } = useGet(KPIS)
  const ld = (v: string) => (isLoading ? '…' : v)
  return (<>
    <PageHeader title="Proof of Reserve" sub="Verified vault gold versus IGLD in circulation." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-bad/10 p-4 text-sm text-bad">{(error as Error).message}</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile label="Vault gold (verified)" value={ld(grams(k?.total_verified_vault_grams))} />
      <KpiTile label="IGLD in circulation" value={ld(grams(k?.total_minted_igld_grams))} hint="1 IGLD = 1 g" />
      <KpiTile accent label="Backing ratio" value={ld(`${n(k?.backing_ratio_percent).toFixed(1)}%`)} hint={n(k?.backing_ratio_percent) >= 100 ? 'Fully backed' : 'Review required'} />
      <KpiTile label="Gold rate / gram" value={ld(pkr(k?.live_pkr_per_gram))} />
    </div>
    <section className="mt-8 rounded-[14px] border border-line bg-paper">
      <h2 className="flex items-center gap-2 border-b border-line p-4 font-medium"><ShieldCheck size={16} className="text-ok" /> Recent activity</h2>
      {!(k?.recent_audit_txs?.length) ? <p className="p-6 text-sm text-muted">No activity yet.</p> :
        <ul className="divide-y divide-line">{k.recent_audit_txs.map((t: any) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span><b>{t.action}</b> <span className="text-muted">· {t.module} · {t.actor_email ?? 'system'} · {when(t.created_at)}</span></span>
            {t.tx_hash && <TxHashBadge hash={t.tx_hash} />}</li>))}</ul>}
    </section></>)
}

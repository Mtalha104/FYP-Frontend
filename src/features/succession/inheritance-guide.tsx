import { BookOpen, Download, ExternalLink, FileText, Landmark, ScrollText } from 'lucide-react'
import { Card } from '../../components/ui'

export const GUIDE_PDF = '/docs/amanat-inheritance-rules.pdf'

const STEPS = [
  ['Funeral & burial', 'Paid first, in a moderate amount.'],
  ['Debts', 'All loans, bills and any unpaid mahr.'],
  ['Will (wasiyyah)', 'Up to one-third of the rest, only to non-heirs.'],
  ['Heirs', 'Everything left is shared by the fixed shares below.'],
]

const SHARES: [string, string, string, string][] = [
  ['Husband', '1/4', '1/2', '4:12'],
  ['Wife (wives share it)', '1/8', '1/4', '4:12'],
  ['Father', '1/6 (+ remainder if only daughters)', 'Remainder', '4:11'],
  ['Mother', '1/6', '1/3 (1/6 with 2+ siblings)', '4:11'],
  ['Sons & daughters', 'Remainder — son gets 2× a daughter', '—', '4:11'],
  ['Daughter(s), no son', '1 daughter 1/2 · 2+ share 2/3', '—', '4:11'],
  ['Full brothers & sisters', 'Only if no son and no father — brother 2× sister', 'Same', '4:176'],
]

const FATWAS = [
  {
    by: 'Jamia Uloom Islamia Allama Binori Town, Karachi',
    no: 'Fatwa No. 144610101465',
    q: 'Widow, one son and two daughters — 32 shares: widow 4, son 14, each daughter 7',
    url: 'https://www.banuri.edu.pk/readquestion/144610101465/20-04-2025',
  },
  {
    by: 'Darul Uloom Deoband, Darul Ifta',
    no: 'Fatwa 786/655/H=05/1435',
    q: 'Dividing houses, cash and 450 g gold among four sons and two daughters — 10 shares',
    url: 'http://www.darulifta-deoband.com/home/en/qa/51806',
    mirror: 'https://islamqa.org/hanafi/darulifta-deoband/110122/',
  },
]

const QURAN = [
  ['4:11', 'Children and parents', 'https://quran.com/4/11'],
  ['4:12', 'Husband and wife; debts and will first', 'https://quran.com/4/12'],
  ['4:176', 'Brothers and sisters', 'https://quran.com/4/176'],
]

const ext = { target: '_blank', rel: 'noreferrer noopener' } as const

export function InheritanceGuide() {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div className="space-y-5">
        {/* Download */}
        <div className="gp-hero-tile gp-hero-glow flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl text-[#2E2104]" style={{ background: 'var(--gp-gradient-gold)' }}>
              <FileText size={22} />
            </span>
            <div>
              <p className="font-display text-[17px] font-bold text-white">How gold is shared after death</p>
              <p className="text-[12.5px] text-[var(--gp-brand-on-dark)]">Amanat inheritance guide · PDF · cites Qur'an & published fatwas</p>
            </div>
          </div>
          <a
            href={GUIDE_PDF}
            download="Amanat-Inheritance-Rules.pdf"
            className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[13.5px] font-semibold text-[#2E2104] hover:brightness-105"
            style={{ background: 'var(--gp-gradient-gold)' }}
          >
            <Download size={16} /> Download PDF
          </a>
        </div>

        <Card title="Before heirs receive anything" subtitle="The order of payment from the estate">
          <ol className="grid gap-3 sm:grid-cols-2">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-3 rounded-xl border border-line bg-raised/60 p-3.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[12px] font-bold text-white">{i + 1}</span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-ink">{t}</span>
                  <span className="text-[12.5px] text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Fixed shares of close family" subtitle="Hanafi school — what Amanat calculates" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-raised text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">
                <tr>
                  <th className="px-5 py-2.5">Heir</th>
                  <th className="px-3 py-2.5">With children</th>
                  <th className="px-3 py-2.5">No children</th>
                  <th className="px-5 py-2.5 text-right">Qur'an</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {SHARES.map(([h, a, b, q]) => (
                  <tr key={h}>
                    <td className="px-5 py-2.5 font-semibold text-ink">{h}</td>
                    <td className="px-3 py-2.5 text-body">{a}</td>
                    <td className="px-3 py-2.5 text-body">{b}</td>
                    <td className="px-5 py-2.5 text-right">
                      <a href={`https://quran.com/${q.replace(':', '/')}`} {...ext} className="font-mono text-[12px] text-brand-blue hover:underline">
                        {q}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line-subtle px-5 py-3 text-[12px] text-subtle">
            Gold given away during life (e.g. at a child's marriage) is not inherited. Two or more brothers/sisters reduce the mother to 1/6.
            Half-siblings, grandchildren and grandparents are handled by the Shariah Officer with a written fatwa.
          </p>
        </Card>
      </div>

      <div className="space-y-5">
        <Card title="Original fatwas" subtitle="Open the source to verify">
          <ul className="space-y-3">
            {FATWAS.map((f) => (
              <li key={f.no} className="rounded-xl border border-line p-4">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-gold-deep">
                  <ScrollText size={13} /> {f.no}
                </p>
                <p className="mt-0.5 text-[13.5px] font-semibold text-ink">{f.by}</p>
                <p className="mt-1 text-[12.5px] text-muted">{f.q}</p>
                <div className="mt-2.5 flex flex-wrap gap-3 text-[12.5px] font-semibold">
                  <a href={f.url} {...ext} className="inline-flex items-center gap-1 text-forest hover:text-brand-blue">
                    Open original fatwa <ExternalLink size={12} />
                  </a>
                  {f.mirror && (
                    <a href={f.mirror} {...ext} className="inline-flex items-center gap-1 text-subtle hover:text-ink">
                      Archived copy <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Qur'an" subtitle="Surah An-Nisa — the inheritance verses">
          <ul className="divide-y divide-line-subtle">
            {QURAN.map(([v, t, url]) => (
              <li key={v}>
                <a href={url} {...ext} className="flex items-center justify-between gap-3 py-2.5 text-[13px] hover:text-brand-blue">
                  <span className="flex items-center gap-2.5">
                    <BookOpen size={15} className="text-forest" />
                    <span>
                      <b className="font-mono">{v}</b> · {t}
                    </span>
                  </span>
                  <ExternalLink size={13} className="text-subtle" />
                </a>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Pakistani law">
          <a
            href="https://sja.gos.pk/assets/Updated_Laws/Muslim%20Family%20Laws%20Ordinance.1961%20%28Amendments%20upto%20date%29.pdf"
            {...ext}
            className="flex items-start gap-3 text-[13px] hover:text-brand-blue"
          >
            <Landmark size={16} className="mt-0.5 shrink-0 text-forest" />
            <span>
              <b className="block text-ink">Muslim Family Laws Ordinance, 1961 (PDF)</b>
              <span className="text-[12.5px] text-muted">Section 4: orphaned grandchildren receive their late parent's share.</span>
            </span>
          </a>
        </Card>
      </div>
    </div>
  )
}

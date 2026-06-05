import {
  getYtdByCategory,
  getMonthlyTrend,
  getOutOfPoolAttribution,
  getYtdContributed,
  getMonthlyBalanceHistory,
} from '@/lib/queries'
import { fmtUsd, toNum } from '@/lib/utils'
import ExportCsvButton from '@/components/ExportCsvButton'

export const dynamic = 'force-dynamic'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// monthlyTrend.month arrives as a timestamp string ("2026-06-01 00:00:00+00").
function monthLabel(ts: string) {
  const m = Number(ts.slice(5, 7))
  return MONTHS[m - 1] ?? ''
}

export default async function ReportsPage() {
  const [byCategory, monthlyTrend, oopAttribution, ytdContributed, abdulYtd, daraYtd, balanceHistory] =
    await Promise.all([
      getYtdByCategory(),
      getMonthlyTrend(),
      getOutOfPoolAttribution(),
      getYtdContributed(),
      getYtdContributed('Abdul'),
      getYtdContributed('Dara'),
      getMonthlyBalanceHistory(),
    ])

  // Balance-trend chart: last 12 months of cumulative running balance. Bars
  // scale to the largest absolute balance so deficits are visible too.
  const balanceMonths = balanceHistory.slice(-12)
  const maxBalance = Math.max(1, ...balanceMonths.map((b) => Math.abs(toNum(b.running_balance))))

  const ytdOut = byCategory.reduce((sum, r) => sum + toNum(r.total), 0)
  const contributed = toNum(ytdContributed?.total)
  const abdulContributed = toNum(abdulYtd?.total)
  const daraContributed = toNum(daraYtd?.total)
  const oopTotal = oopAttribution.reduce((sum, o) => sum + toNum(o.total), 0)
  const hasOutOfPool = byCategory.some((r) => r.out_of_pool) || oopAttribution.length > 0

  const maxMonth = Math.max(1, ...monthlyTrend.map((m) => toNum(m.total_sent)))
  const maxCat = Math.max(1, ...byCategory.map((c) => toNum(c.total)))

  const stats = [
    { label: 'YTD out', value: fmtUsd(ytdOut), tone: 'text-gray-900' },
    { label: 'YTD contributed', value: fmtUsd(contributed), tone: 'text-primary' },
    { label: 'Abdul · contributed', value: fmtUsd(abdulContributed), tone: 'text-primary' },
    { label: 'Dara · contributed', value: fmtUsd(daraContributed), tone: 'text-primary' },
  ]

  // The reports aggregates are all year-to-date; the CSV exports that same year.
  const year = new Date().getFullYear()

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <h1 className="text-xl font-bold text-gray-900">Reports</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-500">{s.label}</p>
            <p className={`mt-1 text-2xl font-bold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Out-of-pool alert */}
      {hasOutOfPool && (
        <div className="flex items-start gap-2 rounded-2xl bg-blue-50 p-4 text-sm text-blue-700">
          <svg className="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8h.01M11 12h1v4h1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>
            Some sends were paid out of pool ({fmtUsd(oopTotal)} YTD). These don&apos;t
            draw down the shared balance and are attributed to whoever funded them.
          </span>
        </div>
      )}

      {/* Balance history — cumulative running pool balance per month */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">Balance history</h2>
        {balanceMonths.length === 0 ? (
          <p className="text-sm text-gray-400">No activity yet.</p>
        ) : (
          <>
            <div className="flex h-40 items-end justify-between gap-1">
              {balanceMonths.map((b, i) => {
                const running = toNum(b.running_balance)
                const heightPct = (Math.abs(running) / maxBalance) * 100
                const negative = running < 0
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t ${negative ? 'bg-red-500' : 'bg-primary'}`}
                        style={{ height: `${heightPct}%` }}
                        title={`${monthLabel(b.month)} · balance ${fmtUsd(running)} · contributed ${fmtUsd(b.contributed)} · sent ${fmtUsd(b.sent)} · net ${fmtUsd(b.net)}`}
                      />
                    </div>
                    <span className="text-[10px] text-gray-400">{monthLabel(b.month)}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Positive balance
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Deficit
              </span>
            </div>
          </>
        )}
      </section>

      {/* Monthly bar chart */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">Monthly sends (12 months)</h2>
        {monthlyTrend.length === 0 ? (
          <p className="text-sm text-gray-400">No sends yet.</p>
        ) : (
          <>
            <div className="flex h-40 items-end justify-between gap-1">
              {monthlyTrend.map((m, i) => {
                const total = toNum(m.total_sent)
                const oop = toNum(m.oop_total)
                const heightPct = (total / maxMonth) * 100
                const oopPct = total > 0 ? (oop / total) * 100 : 0
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="flex w-full flex-col justify-end overflow-hidden rounded-t bg-primary"
                        style={{ height: `${heightPct}%` }}
                        title={`${fmtUsd(total)}${oop > 0 ? ` · ${fmtUsd(oop)} out of pool` : ''}`}
                      >
                        {oop > 0 && <div className="w-full bg-blue-500" style={{ height: `${oopPct}%` }} />}
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400">{monthLabel(m.month)}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Pool
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Out of pool
              </span>
            </div>
          </>
        )}
      </section>

      {/* Category breakdown */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">By category (YTD)</h2>
        {byCategory.length === 0 ? (
          <p className="text-sm text-gray-400">No sends yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {byCategory.map((c, i) => {
              const total = toNum(c.total)
              const widthPct = (total / maxCat) * 100
              const oop = c.out_of_pool
              return (
                <div key={i}>
                  <div className="flex items-baseline justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-900">
                      {c.category}
                      {oop && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                          out of pool
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-gray-500">
                      {fmtUsd(total)} · {toNum(c.pct)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${oop ? 'bg-blue-500' : 'bg-primary'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <ExportCsvButton year={year} />
    </div>
  )
}

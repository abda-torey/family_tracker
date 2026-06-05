import { fmtUsd, toNum } from '@/lib/utils'

// ContributionStatus — one row per sibling (Abdul, Dara) showing progress
// toward the $1,100 monthly target. Paid in full → teal "Paid" badge; short →
// amber "Owes $X" badge (amber is the project's "needs attention" colour).

export type ContributionRow = {
  contributor: string
  paid: string | number
  target: string | number
  still_owes: string | number
}

export default function ContributionStatus({ rows }: { rows: ContributionRow[] }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-gray-500">Contributions this month</h2>
      <div className="flex flex-col gap-3">
        {rows.map((row) => {
          const paid = toNum(row.paid)
          const target = toNum(row.target)
          const owes = toNum(row.still_owes)
          const pct = target > 0 ? Math.min((paid / target) * 100, 100) : 0
          const settled = owes <= 0

          return (
            <div key={row.contributor} className="rounded-2xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{row.contributor}</span>
                {settled ? (
                  <span className="rounded-full bg-light px-2.5 py-0.5 text-xs font-semibold text-primary">
                    Paid
                  </span>
                ) : (
                  <span className="rounded-full bg-warn/15 px-2.5 py-0.5 text-xs font-semibold text-warn">
                    Owes {fmtUsd(owes)}
                  </span>
                )}
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`h-full rounded-full ${settled ? 'bg-primary' : 'bg-warn'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="mt-2 text-xs text-gray-500">
                {fmtUsd(paid)} of {fmtUsd(target)}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

import {
  getPoolBalance,
  getContributionStatus,
  getBudgetVsActual,
  getRecentSends,
} from '@/lib/queries'
import MonthSelector from '@/components/MonthSelector'
import PoolHero from '@/components/PoolHero'
import ContributionStatus, { type ContributionRow } from '@/components/ContributionStatus'
import BudgetBar from '@/components/BudgetBar'
import TransactionRow from '@/components/TransactionRow'

// Read at request time — the dashboard always reflects the live pool.
export const dynamic = 'force-dynamic'

const SIBLINGS = ['Abdul', 'Dara']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
}

function monthTitle(month: string) {
  const [y, m] = month.split('-').map(Number)
  return `${MONTH_NAMES[(m ?? 1) - 1]} ${y}`
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>
}) {
  const month = (await searchParams).month ?? currentMonth()

  const [pool, contributions, budgets, recentSends] = await Promise.all([
    getPoolBalance(month),
    getContributionStatus(month),
    getBudgetVsActual(month),
    getRecentSends(month),
  ])

  // The contribution query only returns siblings who paid this month — backfill
  // the missing ones so both Abdul and Dara always show (as owing the full target).
  const contributionRows: ContributionRow[] = SIBLINGS.map((name) => {
    const row = contributions.find((c) => c.contributor === name)
    return (
      row ?? { contributor: name, paid: 0, target: 1100, still_owes: 1100 }
    )
  })

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <header>
        <h1 className="mb-3 text-xl font-bold text-gray-900">{monthTitle(month)}</h1>
        <MonthSelector selected={month} />
      </header>

      <PoolHero
        openingBalance={pool.opening_balance}
        contributed={pool.contributed}
        sent={pool.sent}
        closingBalance={pool.closing_balance}
        net={pool.net}
      />

      <ContributionStatus rows={contributionRows} />

      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">Budget vs actual</h2>
        {budgets.length === 0 ? (
          <p className="text-sm text-gray-400">No budgets set.</p>
        ) : (
          <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4">
            {budgets.map((b) => (
              <BudgetBar
                key={b.category}
                category={b.category}
                spent={b.spent}
                cap={b.monthly_cap}
                pct={b.pct}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-sm font-semibold text-gray-500">Recent sends</h2>
        {recentSends.length === 0 ? (
          <p className="py-3 text-sm text-gray-400">No sends this month yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentSends.map((s) => (
              <TransactionRow key={s.id} send={s} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

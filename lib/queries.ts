// lib/queries.ts — all aggregation SQL queries for the dashboard & reports.
//
// These use db.execute(sql`...`) rather than the Drizzle query builder because
// the builder can't express the window functions and CTEs below as cleanly.
// Simple CRUD (insert a send, fetch recipients) should use the query builder
// normally — reserve raw SQL for the aggregations here.
//
// Postgres `numeric` comes back as a string; wrap any amount with toNum() at
// the point it reaches React state or arithmetic.
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import { toNum } from '@/lib/utils'

// 1. Pool balance for a given month (:month = 'YYYY-MM-DD', first of the month).
//    Fully derived — never stored. The opening balance is everything contributed
//    minus every pool send BEFORE this month; the closing balance carries into
//    next month as its opening. out_of_pool sends never touch the pool balance.
export async function getPoolBalance(month: string) {
  // 1. All-time totals up to the end of the PREVIOUS month = opening balance.
  const opening = (await db.execute(sql`
    SELECT
      COALESCE(SUM(c.amount_usd), 0) -
      COALESCE((
        SELECT SUM(amount_usd) FROM sends
        WHERE out_of_pool = false
        AND date < date_trunc('month', ${month}::date)
      ), 0) AS opening_balance
    FROM contributions c
    WHERE c.date < date_trunc('month', ${month}::date)
  `)) as unknown as { opening_balance: string }[]

  // 2. This month's activity.
  const activity = (await db.execute(sql`
    WITH c AS (
      SELECT COALESCE(SUM(amount_usd), 0) AS contributed
      FROM contributions
      WHERE date_trunc('month', date) = date_trunc('month', ${month}::date)
    ),
    s AS (
      SELECT COALESCE(SUM(amount_usd), 0) AS sent
      FROM sends
      WHERE date_trunc('month', date) = date_trunc('month', ${month}::date)
      AND out_of_pool = false
    )
    SELECT contributed, sent, contributed - sent AS net
    FROM c, s
  `)) as unknown as { contributed: string; sent: string; net: string }[]

  const openingBalance = toNum(opening[0]?.opening_balance)
  const contributed    = toNum(activity[0]?.contributed)
  const sent           = toNum(activity[0]?.sent)
  const net            = contributed - sent
  const closingBalance = openingBalance + net

  return {
    opening_balance: openingBalance,
    contributed,
    sent,
    net,
    closing_balance: closingBalance,
    // closing_balance carries into next month as its opening
  }
}

// 1c. Running pool balance per month, for the Reports balance-trend chart.
//     One row per month that had any pool activity; running_balance is the
//     cumulative (opening + net) balance through that month.
export async function getMonthlyBalanceHistory() {
  const result = (await db.execute(sql`
    WITH months AS (
      SELECT date_trunc('month', date) AS month
      FROM contributions
      UNION
      SELECT date_trunc('month', date)
      FROM sends WHERE out_of_pool = false
    ),
    monthly AS (
      SELECT
        m.month,
        COALESCE((
          SELECT SUM(amount_usd) FROM contributions
          WHERE date_trunc('month', date) = m.month
        ), 0) AS contributed,
        COALESCE((
          SELECT SUM(amount_usd) FROM sends
          WHERE out_of_pool = false
          AND date_trunc('month', date) = m.month
        ), 0) AS sent
      FROM months m
    )
    SELECT
      month,
      contributed,
      sent,
      contributed - sent AS net,
      SUM(contributed - sent) OVER (
        ORDER BY month
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
      ) AS running_balance
    FROM monthly
    ORDER BY month
  `)) as unknown as Array<{
    month: string
    contributed: string
    sent: string
    net: string
    running_balance: string
  }>
  return result
}

// 1b. Recent sends for a given month, newest first, with recipient name joined.
//     Feeds the Home "Recent sends" list. Amounts come back as strings.
export async function getRecentSends(month: string, limit = 8) {
  const result = await db.execute(sql`
    select
      s.id, s.date, s.category, s.amount_usd, s.via, s.note,
      s.out_of_pool, s.funded_by, r.name as recipient_name
    from sends s
    left join recipients r on r.id = s.recipient_id
    where date_trunc('month', s.date) = date_trunc('month', ${month}::date)
    order by s.date desc, s.created_at desc
    limit ${limit}
  `)
  return result as unknown as {
    id: string; date: string; category: string; amount_usd: string;
    via: string | null; note: string | null; out_of_pool: boolean;
    funded_by: string | null; recipient_name: string | null
  }[]
}

// 2. Contribution status per sibling for a given month (target $1,100 each)
export async function getContributionStatus(month: string) {
  const result = await db.execute(sql`
    select
      contributor,
      sum(amount_usd)                     as paid,
      1100                                as target,
      greatest(1100 - sum(amount_usd), 0) as still_owes
    from contributions
    where date_trunc('month', date) = date_trunc('month', ${month}::date)
    group by contributor
  `)
  return result as unknown as {
    contributor: string; paid: string; target: string; still_owes: string
  }[]
}

// 3. Budget vs actual per category for a given month
export async function getBudgetVsActual(month: string) {
  const result = await db.execute(sql`
    select
      b.category,
      b.monthly_cap,
      coalesce(sum(s.amount_usd), 0)                              as spent,
      b.monthly_cap - coalesce(sum(s.amount_usd), 0)             as remaining,
      round(coalesce(sum(s.amount_usd), 0) / b.monthly_cap * 100) as pct
    from budgets b
    left join sends s
      on s.category = b.category
      and date_trunc('month', s.date) = date_trunc('month', ${month}::date)
    where b.effective_from = (
      select max(effective_from) from budgets b2
      where b2.category = b.category
      and b2.effective_from <= ${month}::date
    )
    group by b.category, b.monthly_cap
  `)
  return result as unknown as {
    category: string; monthly_cap: string; spent: string;
    remaining: string; pct: string
  }[]
}

// 3b. Pool contributions year-to-date (for the Reports cards). Pass a
//     contributor name to scope it to one sibling (e.g. 'Abdul' | 'Dara');
//     omit it for the combined total.
export async function getYtdContributed(contributor?: string) {
  const result = await db.execute(sql`
    select coalesce(sum(amount_usd), 0) as total
    from contributions
    where extract(year from date) = extract(year from current_date)
    ${contributor ? sql`and contributor = ${contributor}` : sql``}
  `)
  return result[0] as unknown as { total: string }
}

// 4. YTD by category with percentage
export async function getYtdByCategory() {
  const result = await db.execute(sql`
    select
      category,
      out_of_pool,
      sum(amount_usd)                                                   as total,
      round(100.0 * sum(amount_usd) / sum(sum(amount_usd)) over (), 1) as pct
    from sends
    where extract(year from date) = extract(year from current_date)
    group by category, out_of_pool
    order by total desc
  `)
  return result as unknown as {
    category: string; out_of_pool: boolean; total: string; pct: string
  }[]
}

// 5. Monthly trend — last 12 months (total sent + out-of-pool portion)
export async function getMonthlyTrend() {
  const result = await db.execute(sql`
    select
      date_trunc('month', date)                              as month,
      sum(amount_usd)                                        as total_sent,
      sum(case when out_of_pool then amount_usd else 0 end)  as oop_total
    from sends
    where date >= current_date - interval '12 months'
    group by 1 order by 1
  `)
  return result as unknown as {
    month: string; total_sent: string; oop_total: string
  }[]
}

// 6. Out-of-pool attribution per contributor YTD.
//    Splits 'Both' rows 50/50 so Abdul and Dara totals are always accurate —
//    a naive GROUP BY funded_by would drop 'Both' money from the stat cards.
export async function getOutOfPoolAttribution() {
  const result = await db.execute(sql`
    with consolidated_oop as (
      -- Direct attributions
      select funded_by as contributor, amount_usd
      from sends
      where out_of_pool = true
        and funded_by in ('Abdul', 'Dara')
        and extract(year from date) = extract(year from current_date)
      union all
      -- 'Both' -> Abdul's half
      select 'Abdul' as contributor, amount_usd * 0.5
      from sends
      where out_of_pool = true
        and funded_by = 'Both'
        and extract(year from date) = extract(year from current_date)
      union all
      -- 'Both' -> Dara's half
      select 'Dara' as contributor, amount_usd * 0.5
      from sends
      where out_of_pool = true
        and funded_by = 'Both'
        and extract(year from date) = extract(year from current_date)
    )
    select contributor, sum(amount_usd) as total, count(*) as tx_count
    from consolidated_oop
    group by contributor
  `)
  return result as unknown as {
    contributor: string; total: string; tx_count: string
  }[]
}

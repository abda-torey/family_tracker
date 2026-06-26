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
import { sql, eq, type SQL } from 'drizzle-orm'
import { contributors, recipients } from '@/lib/schema'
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

// ───────────────────────────────────────────────────────────────────────────
// Reports screen + sender/recipient profiles. Every function takes optional
// year/month filters — when both are omitted the result is all-time. year/month
// are numbers (e.g. 2026, 6); callers parse them from query params first.
// ───────────────────────────────────────────────────────────────────────────

// Append an ` and extract(...) = ...` fragment for the optional year/month
// filters on a date column. Empty when both are omitted. `col` is a trusted
// literal (e.g. 'date', 's.date') interpolated raw.
function periodConds(col: string, year?: number, month?: number): SQL {
  const parts: SQL[] = []
  if (year != null) parts.push(sql`extract(year from ${sql.raw(col)}) = ${year}`)
  if (month != null) parts.push(sql`extract(month from ${sql.raw(col)}) = ${month}`)
  return parts.length ? sql` and ${sql.join(parts, sql` and `)}` : sql``
}

// Exclusive upper bound (first day AFTER the window) for the cumulative pool
// balance. null = all-time. A month without a year can't bound a cumulative
// balance, so it falls back to all-time.
function periodUpperBound(year?: number, month?: number): string | null {
  if (year == null) return null
  if (month == null) return `${year + 1}-01-01`
  const ny = month === 12 ? year + 1 : year
  const nm = month === 12 ? 1 : month + 1
  return `${ny}-${String(nm).padStart(2, '0')}-01`
}

// Collapse raw {category, amount} rows into a descending {category, total} list.
function rollUpByCategory(rows: { category: string; amount: string }[]) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.category, (map.get(r.category) ?? 0) + toNum(r.amount))
  return [...map.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
}

// Section 2 — four summary metrics for the filtered period.
export async function getReportsSummary(year?: number, month?: number) {
  const totals = (await db.execute(sql`
    select
      coalesce((select sum(amount_usd) from sends where true ${periodConds('date', year, month)}), 0)               as total_sent,
      coalesce((select sum(amount_usd) from sends where out_of_pool = true ${periodConds('date', year, month)}), 0) as oop_total,
      coalesce((select sum(amount_usd) from contributions where true ${periodConds('date', year, month)}), 0)       as total_contributed
  `)) as unknown as { total_sent: string; oop_total: string; total_contributed: string }[]

  // Closing pool balance = all contributions minus all pool sends up to the end
  // of the window (cumulative, never stored).
  const upper = periodUpperBound(year, month)
  const cContrib = upper ? sql`where date < ${upper}::date` : sql``
  const cSends = upper
    ? sql`where out_of_pool = false and date < ${upper}::date`
    : sql`where out_of_pool = false`
  const bal = (await db.execute(sql`
    select
      coalesce((select sum(amount_usd) from contributions ${cContrib}), 0)
      - coalesce((select sum(amount_usd) from sends ${cSends}), 0) as pool_balance
  `)) as unknown as { pool_balance: string }[]

  return {
    totalSent: toNum(totals[0]?.total_sent),
    totalContributed: toNum(totals[0]?.total_contributed),
    outOfPoolTotal: toNum(totals[0]?.oop_total),
    poolBalance: toNum(bal[0]?.pool_balance),
  }
}

// Section 3 — total per category for the period. Pool sends keep their category;
// every out-of-pool send is bucketed into a single 'Out-of-pool' bar. Descending.
export async function getCategoryBreakdown(year?: number, month?: number) {
  const result = (await db.execute(sql`
    select
      case when out_of_pool then 'Out-of-pool' else category end as category,
      coalesce(sum(amount_usd), 0)                               as total
    from sends
    where true ${periodConds('date', year, month)}
    group by 1
    order by total desc
  `)) as unknown as { category: string; total: string }[]
  return result.map((r) => ({ category: r.category, total: toNum(r.total) }))
}

// Section 4 — one row per contributor, ranked by total "sent" (pool deposits +
// out-of-pool sends they funded). Matched by id OR legacy name so historical
// rows (whose *_id columns are null) still attribute. Only contributors with
// activity in the period appear. poolOnly restricts to pool members.
export async function getAllSendersSummary(year?: number, month?: number, poolOnly = false) {
  const result = (await db.execute(sql`
    with sender_tx as (
      select co.id as id, co.name as name, co.is_pool_member as is_pool_member,
             c.amount_usd as amount, c.date as date
      from contributors co
      join contributions c on (c.contributor_id = co.id or c.contributor = co.name)
      union all
      select co.id, co.name, co.is_pool_member, s.amount_usd, s.date
      from contributors co
      join sends s on (s.funded_by_id = co.id or s.funded_by = co.name)
      where s.out_of_pool = true
    )
    select id, name, is_pool_member,
           coalesce(sum(amount), 0) as total,
           count(*)                 as tx_count
    from sender_tx
    where true ${periodConds('date', year, month)}
      ${poolOnly ? sql`and is_pool_member = true` : sql``}
    group by id, name, is_pool_member
    order by total desc, name
  `)) as unknown as { id: string; name: string; is_pool_member: boolean; total: string; tx_count: string }[]
  return result.map((r) => ({
    id: r.id,
    name: r.name,
    isPoolMember: r.is_pool_member,
    total: toNum(r.total),
    txCount: toNum(r.tx_count),
  }))
}

// Section 5 — one row per recipient, ranked by total received in the period.
export async function getAllRecipientsSummary(year?: number, month?: number) {
  const result = (await db.execute(sql`
    select r.id, r.name, r.role, r.location,
           coalesce(sum(s.amount_usd), 0) as total,
           count(s.id)                    as tx_count
    from recipients r
    join sends s on s.recipient_id = r.id
    where true ${periodConds('s.date', year, month)}
    group by r.id, r.name, r.role, r.location
    order by total desc, r.name
  `)) as unknown as {
    id: string; name: string; role: string | null; location: string | null; total: string; tx_count: string
  }[]
  return result.map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role,
    location: r.location,
    total: toNum(r.total),
    txCount: toNum(r.tx_count),
  }))
}

// Section 6 — one sender's profile. Pool deposits (contributions) + the
// out-of-pool sends they funded, unified into one transaction set. Returns null
// when the contributor id is unknown.
export async function getSenderSummary(contributorId: string, year?: number, month?: number) {
  const [contributor] = await db.select().from(contributors).where(eq(contributors.id, contributorId))
  if (!contributor) return null

  const rows = (await db.execute(sql`
    select date, kind, category, amount, counterparty from (
      select c.date as date, 'Pool deposit' as kind, 'Pool deposit' as category,
             c.amount_usd as amount, null::text as counterparty
      from contributions c
      where (c.contributor_id = ${contributorId} or c.contributor = ${contributor.name})
      union all
      select s.date, 'Out-of-pool' as kind, s.category as category,
             s.amount_usd as amount, r.name as counterparty
      from sends s
      left join recipients r on r.id = s.recipient_id
      where s.out_of_pool = true
        and (s.funded_by_id = ${contributorId} or s.funded_by = ${contributor.name})
    ) tx
    where true ${periodConds('date', year, month)}
    order by date desc
  `)) as unknown as {
    date: string; kind: string; category: string; amount: string; counterparty: string | null
  }[]

  const amounts = rows.map((r) => toNum(r.amount))
  return {
    id: contributor.id,
    name: contributor.name,
    isPoolMember: contributor.is_pool_member,
    total: amounts.reduce((s, n) => s + n, 0),
    txCount: rows.length,
    largest: amounts.length ? Math.max(...amounts) : 0,
    latest: rows[0]?.date ?? null,
    byCategory: rollUpByCategory(rows),
    transactions: rows.map((r) => ({
      date: r.date,
      kind: r.kind,
      category: r.category,
      amount: toNum(r.amount),
      counterparty: r.counterparty,
    })),
  }
}

// Section 7 — one recipient's profile. All sends to them, unified into a
// transaction set. Returns null when the recipient id is unknown.
export async function getRecipientSummary(recipientId: string, year?: number, month?: number) {
  const [recipient] = await db.select().from(recipients).where(eq(recipients.id, recipientId))
  if (!recipient) return null

  const rows = (await db.execute(sql`
    select s.date as date, s.category as category, s.amount_usd as amount,
           s.out_of_pool as out_of_pool, s.funded_by as funder, s.via as via
    from sends s
    where s.recipient_id = ${recipientId} ${periodConds('s.date', year, month)}
    order by s.date desc
  `)) as unknown as {
    date: string; category: string; amount: string;
    out_of_pool: boolean; funder: string | null; via: string | null
  }[]

  const amounts = rows.map((r) => toNum(r.amount))
  return {
    id: recipient.id,
    name: recipient.name,
    role: recipient.role,
    location: recipient.location,
    total: amounts.reduce((s, n) => s + n, 0),
    txCount: rows.length,
    largest: amounts.length ? Math.max(...amounts) : 0,
    latest: rows[0]?.date ?? null,
    byCategory: rollUpByCategory(rows),
    transactions: rows.map((r) => ({
      date: r.date,
      category: r.category,
      amount: toNum(r.amount),
      outOfPool: r.out_of_pool,
      funder: r.funder,
      via: r.via,
    })),
  }
}

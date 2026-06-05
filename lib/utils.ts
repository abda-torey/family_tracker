// lib/utils.ts

// Postgres `numeric` columns come back from the driver as strings ("670.00" not
// 670). The `.$type<number>()` cast on the schema is compile-time only — the
// runtime value is still a string. Use toNum() everywhere an `amount_usd` value
// reaches a component or an arithmetic expression.
export const toNum = (v: string | number | null | undefined): number =>
  v == null ? 0 : Number(v)

// Whole-dollar USD formatting for the dashboard (e.g. "$1,100"). Accepts the
// raw numeric strings the driver returns — runs them through toNum() first.
export const fmtUsd = (v: string | number | null | undefined): string =>
  toNum(v).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })

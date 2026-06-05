// app/api/budget/route.ts — GET budget vs actual for a month.
//
// Defaults to the current month; pass ?month=YYYY-MM-DD to query another month.
// Amounts come back as numeric strings — the client wraps them with toNum().
import { getBudgetVsActual } from '@/lib/queries'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get('month') ?? new Date().toISOString().slice(0, 10)

  const budgets = await getBudgetVsActual(month)
  return Response.json(budgets)
}

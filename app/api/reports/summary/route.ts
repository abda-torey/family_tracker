// app/api/reports/summary/route.ts — GET the four reports summary metrics for
// the filtered period: total sent, total contributed, closing pool balance,
// out-of-pool total. Amounts are returned as numbers (already toNum()'d).
//
//   GET /api/reports/summary?year=2026&month=6   (year/month optional → all-time)
import { getReportsSummary } from '@/lib/queries'
import type { NextRequest } from 'next/server'

// '2026' → 2026; 'all' / '' / null / non-numeric → undefined (all-time)
const parseNum = (v: string | null) =>
  v && v !== 'all' && Number.isFinite(Number(v)) ? Number(v) : undefined

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const year = parseNum(searchParams.get('year'))
  const month = parseNum(searchParams.get('month'))
  return Response.json(await getReportsSummary(year, month))
}

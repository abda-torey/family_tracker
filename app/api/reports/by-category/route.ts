// app/api/reports/by-category/route.ts — GET category totals for the filtered
// period, descending. Pool sends keep their category; all out-of-pool sends are
// bucketed as a single 'Out-of-pool' category.
//
//   GET /api/reports/by-category?year=2026&month=6   (optional → all-time)
import { getCategoryBreakdown } from '@/lib/queries'
import type { NextRequest } from 'next/server'

const parseNum = (v: string | null) =>
  v && v !== 'all' && Number.isFinite(Number(v)) ? Number(v) : undefined

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const year = parseNum(searchParams.get('year'))
  const month = parseNum(searchParams.get('month'))
  return Response.json(await getCategoryBreakdown(year, month))
}

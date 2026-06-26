// app/api/reports/senders/route.ts — GET contributors ranked by total sent
// (pool deposits + out-of-pool sends they funded) for the filtered period.
//
//   GET /api/reports/senders?year=2026&month=6&pool_only=true   (all optional)
import { getAllSendersSummary } from '@/lib/queries'
import type { NextRequest } from 'next/server'

const parseNum = (v: string | null) =>
  v && v !== 'all' && Number.isFinite(Number(v)) ? Number(v) : undefined

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const year = parseNum(searchParams.get('year'))
  const month = parseNum(searchParams.get('month'))
  const poolOnly = searchParams.get('pool_only') === 'true'
  return Response.json(await getAllSendersSummary(year, month, poolOnly))
}

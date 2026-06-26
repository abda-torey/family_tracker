// app/api/reports/recipients/route.ts — GET recipients ranked by total received
// for the filtered period.
//
//   GET /api/reports/recipients?year=2026&month=6   (optional → all-time)
import { getAllRecipientsSummary } from '@/lib/queries'
import type { NextRequest } from 'next/server'

const parseNum = (v: string | null) =>
  v && v !== 'all' && Number.isFinite(Number(v)) ? Number(v) : undefined

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const year = parseNum(searchParams.get('year'))
  const month = parseNum(searchParams.get('month'))
  return Response.json(await getAllRecipientsSummary(year, month))
}

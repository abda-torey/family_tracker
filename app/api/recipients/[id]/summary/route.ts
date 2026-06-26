// app/api/recipients/[id]/summary/route.ts — GET one recipient's profile data
// (totals + category breakdown + transaction list) for the period.
//
//   GET /api/recipients/:id/summary?year=2026&month=6   (year/month optional)
import { getRecipientSummary } from '@/lib/queries'
import type { NextRequest } from 'next/server'

const parseNum = (v: string | null) =>
  v && v !== 'all' && Number.isFinite(Number(v)) ? Number(v) : undefined

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const { searchParams } = req.nextUrl
  const year = parseNum(searchParams.get('year'))
  const month = parseNum(searchParams.get('month'))

  const data = await getRecipientSummary(id, year, month)
  if (!data) return Response.json({ error: 'Recipient not found' }, { status: 404 })
  return Response.json(data)
}

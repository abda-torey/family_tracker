// app/api/contributions/route.ts — money IN to the central account.
//
//   GET   list contributions (optional ?month=YYYY-MM-DD, ?contributor)
//   POST  log a contribution
//
// Only Abdul and Dara deposit into the pool (Abda is the on-ground coordinator).
import { db } from '@/lib/db'
import { contributions } from '@/lib/schema'
import { and, desc, eq, sql } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

const CONTRIBUTORS = ['Abdul', 'Dara']

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const month = searchParams.get('month')
  const contributor = searchParams.get('contributor')

  const filters = []
  if (month) {
    filters.push(
      sql`date_trunc('month', ${contributions.date}) = date_trunc('month', ${month}::date)`
    )
  }
  if (contributor) filters.push(eq(contributions.contributor, contributor))

  const rows = await db
    .select()
    .from(contributions)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(contributions.date), desc(contributions.created_at))

  return Response.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json()

  if (!body.date || !body.contributor || body.amount_usd == null) {
    return Response.json(
      { error: 'date, contributor and amount_usd are required' },
      { status: 400 }
    )
  }
  if (!CONTRIBUTORS.includes(body.contributor)) {
    return Response.json(
      { error: `contributor must be one of ${CONTRIBUTORS.join(', ')}` },
      { status: 400 }
    )
  }

  const [created] = await db
    .insert(contributions)
    .values({
      date: body.date,
      contributor: body.contributor,
      amount_usd: Number(body.amount_usd),
      method: body.method ?? null,
      note: body.note ?? null,
    })
    .returning()

  return Response.json(created, { status: 201 })
}

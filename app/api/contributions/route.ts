// app/api/contributions/route.ts — money IN to the central account.
//
//   GET   list contributions (optional ?month=YYYY-MM-DD, ?contributor)
//   POST  log a contribution
//
// Pool deposits are validated against the contributors table (active pool
// members), not a hardcoded list, so admin-managed contributors work end to end.
import { db } from '@/lib/db'
import { contributions, contributors } from '@/lib/schema'
import { and, desc, eq, sql } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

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

  // Must be an active pool member. Capture the relational id alongside the
  // legacy text name so contributions.contributor_id is populated for new rows.
  const [funder] = await db
    .select()
    .from(contributors)
    .where(
      and(
        eq(contributors.name, body.contributor),
        eq(contributors.active, true),
        eq(contributors.is_pool_member, true)
      )
    )
  if (!funder) {
    return Response.json(
      { error: `${body.contributor} is not an active pool contributor` },
      { status: 400 }
    )
  }

  const [created] = await db
    .insert(contributions)
    .values({
      date: body.date,
      contributor: funder.name,
      contributorId: funder.id,
      amount_usd: Number(body.amount_usd),
      method: body.method ?? null,
      note: body.note ?? null,
    })
    .returning()

  return Response.json(created, { status: 201 })
}

// app/api/sends/route.ts — money OUT of the central account.
//
//   GET    list sends (optional ?month=YYYY-MM-DD, ?category, ?limit)
//   POST   create a send
//   PATCH  update a send (id in body)
//   DELETE remove a send (?id=)
//
// Out-of-pool rule: a send with out_of_pool = true is NOT deducted from the
// pool balance and MUST carry funded_by_id — the single primary funder (any
// active contributor). A genuinely split send is logged as two separate sends.
// When out_of_pool is false, both funder fields are forced to null so they
// never carry over. The legacy funded_by text label is kept in sync with the
// resolved contributor name for backward compatibility with the reports queries.
import { db } from '@/lib/db'
import { sends, recipients, contributors } from '@/lib/schema'
import { createServerComponentClient } from '@/lib/supabase/server'
import { and, desc, eq, sql } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

// Shared out-of-pool / funder validation. Resolves funded_by_id to an active
// contributor, mirrors its name into funded_by, and nulls both when the send is
// paid from the pool. Returns an error message or null.
async function resolveFunder(body: {
  out_of_pool?: boolean
  funded_by_id?: string | null
  funded_by?: string | null
}) {
  if (body.out_of_pool) {
    if (!body.funded_by_id) return 'funded_by_id required when out_of_pool is true'
    const [funder] = await db
      .select()
      .from(contributors)
      .where(eq(contributors.id, body.funded_by_id))
    if (!funder || !funder.active) {
      return 'funded_by_id must reference an active contributor'
    }
    // Keep the legacy text label in sync with the resolved contributor.
    body.funded_by = funder.name
  } else {
    // Never carry the funder over when the send is paid from the pool.
    body.funded_by = null
    body.funded_by_id = null
  }
  return null
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const month = searchParams.get('month')
  const year = searchParams.get('year')
  const category = searchParams.get('category')
  const limitParam = searchParams.get('limit')
  const limit = limitParam ? Math.min(Number(limitParam) || 0, 500) : undefined

  const filters = []
  if (month) {
    filters.push(sql`date_trunc('month', ${sends.date}) = date_trunc('month', ${month}::date)`)
  }
  if (year) {
    filters.push(sql`extract(year from ${sends.date}) = ${Number(year)}`)
  }
  if (category) filters.push(eq(sends.category, category))

  let query = db
    .select({
      id: sends.id,
      date: sends.date,
      recipient_id: sends.recipient_id,
      recipient_name: recipients.name,
      category: sends.category,
      amount_usd: sends.amount_usd,
      via: sends.via,
      note: sends.note,
      out_of_pool: sends.out_of_pool,
      funded_by: sends.funded_by,
      funded_by_id: sends.funded_by_id,
      logged_by: sends.logged_by,
      created_at: sends.created_at,
    })
    .from(sends)
    .leftJoin(recipients, eq(sends.recipient_id, recipients.id))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(sends.date), desc(sends.created_at))
    .$dynamic()

  if (limit) query = query.limit(limit)

  return Response.json(await query)
}

export async function POST(req: Request) {
  const body = await req.json()

  if (!body.date || !body.category || body.amount_usd == null) {
    return Response.json(
      { error: 'date, category and amount_usd are required' },
      { status: 400 }
    )
  }

  const oopError = await resolveFunder(body)
  if (oopError) return Response.json({ error: oopError }, { status: 400 })

  // Record who entered the row (Supabase user id from the session)
  const supabase = await createServerComponentClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [created] = await db
    .insert(sends)
    .values({
      date: body.date,
      recipient_id: body.recipient_id ?? null,
      category: body.category,
      amount_usd: Number(body.amount_usd),
      via: body.via ?? null,
      note: body.note ?? null,
      out_of_pool: body.out_of_pool ?? false,
      funded_by: body.funded_by,
      funded_by_id: body.funded_by_id ?? null,
      logged_by: user?.id ?? null,
    })
    .returning()

  return Response.json(created, { status: 201 })
}

export async function PATCH(req: Request) {
  const body = await req.json()
  if (!body.id) {
    return Response.json({ error: 'id is required' }, { status: 400 })
  }

  // Only re-validate out-of-pool when a relevant field is part of this update
  if ('out_of_pool' in body || 'funded_by_id' in body || 'funded_by' in body) {
    const oopError = await resolveFunder(body)
    if (oopError) return Response.json({ error: oopError }, { status: 400 })
  }

  // Build the patch from supplied fields only, leaving others untouched
  const fields = ['date', 'recipient_id', 'category', 'amount_usd', 'via', 'note', 'out_of_pool', 'funded_by', 'funded_by_id'] as const
  const patch: Record<string, unknown> = {}
  for (const f of fields) {
    if (f in body) patch[f] = f === 'amount_usd' ? Number(body[f]) : body[f]
  }

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: 'no fields to update' }, { status: 400 })
  }

  const [updated] = await db
    .update(sends)
    .set(patch)
    .where(eq(sends.id, body.id))
    .returning()

  if (!updated) return Response.json({ error: 'Send not found' }, { status: 404 })
  return Response.json(updated)
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return Response.json({ error: 'id is required' }, { status: 400 })

  const [deleted] = await db.delete(sends).where(eq(sends.id, id)).returning()
  if (!deleted) return Response.json({ error: 'Send not found' }, { status: 404 })

  return Response.json({ ok: true, id: deleted.id })
}

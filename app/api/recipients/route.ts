// app/api/recipients/route.ts — recipients for the send-form chips and the
// admin management UI.
//
//   GET    /api/recipients            → active recipients (send-form chips)
//          /api/recipients?all=true    → every recipient (admin, incl. inactive)
//   POST   create a recipient   { name, role?, location? }
//   PATCH  update a recipient   { id, name?, role?, location?, active? }
//
// No hard deletes — deactivate (active = false) to preserve historical sends.
import { db } from '@/lib/db'
import { recipients } from '@/lib/schema'
import { asc, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const all = req.nextUrl.searchParams.get('all') === 'true'

  const rows = await db
    .select()
    .from(recipients)
    .where(all ? undefined : eq(recipients.active, true))
    .orderBy(asc(recipients.name))

  return Response.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json()
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return Response.json({ error: 'name is required' }, { status: 400 })

  const [created] = await db
    .insert(recipients)
    .values({
      name,
      role: body.role?.trim() || null,
      location: body.location?.trim() || null,
    })
    .returning()

  return Response.json(created, { status: 201 })
}

export async function PATCH(req: Request) {
  const body = await req.json()
  if (!body.id) return Response.json({ error: 'id is required' }, { status: 400 })

  const patch: Record<string, unknown> = {}
  if (typeof body.name === 'string') {
    const name = body.name.trim()
    if (!name) return Response.json({ error: 'name cannot be empty' }, { status: 400 })
    patch.name = name
  }
  if ('role' in body) patch.role = body.role?.trim() || null
  if ('location' in body) patch.location = body.location?.trim() || null
  if (typeof body.active === 'boolean') patch.active = body.active

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: 'no fields to update' }, { status: 400 })
  }

  const [updated] = await db
    .update(recipients)
    .set(patch)
    .where(eq(recipients.id, body.id))
    .returning()

  if (!updated) return Response.json({ error: 'Recipient not found' }, { status: 404 })
  return Response.json(updated)
}

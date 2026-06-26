// app/api/contributors/route.ts — contributors for the form chips and the
// admin management UI.
//
//   GET    /api/contributors                 → active contributors
//          /api/contributors?pool_only=true   → active pool members only
//          /api/contributors?all=true         → every contributor (admin, incl. inactive)
//   POST   create a contributor   { name, monthly_target?, is_pool_member? }
//   PATCH  update a contributor   { id, name?, monthly_target?, is_pool_member?, active? }
//
// Pool members deposit into the pool and carry a monthly_target; occasional
// senders send directly out-of-pool with no target. No hard deletes — deactivate
// (active = false) to preserve relational history.
import { db } from '@/lib/db'
import { contributors } from '@/lib/schema'
import { and, asc, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const poolOnly = searchParams.get('pool_only') === 'true'
  const all = searchParams.get('all') === 'true'

  const filters = []
  if (!all) filters.push(eq(contributors.active, true))
  if (poolOnly) filters.push(eq(contributors.is_pool_member, true))

  const rows = await db
    .select()
    .from(contributors)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(asc(contributors.name))

  return Response.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json()
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return Response.json({ error: 'name is required' }, { status: 400 })

  // A monthly_target implies a pool member by default; callers may override.
  const monthly_target = body.monthly_target == null ? null : Number(body.monthly_target)
  const is_pool_member =
    typeof body.is_pool_member === 'boolean' ? body.is_pool_member : monthly_target != null

  try {
    const [created] = await db
      .insert(contributors)
      .values({ name, monthly_target, is_pool_member })
      .returning()
    return Response.json(created, { status: 201 })
  } catch (e) {
    // Unique violation on name
    if (e instanceof Error && /unique|duplicate/i.test(e.message)) {
      return Response.json({ error: `Contributor "${name}" already exists` }, { status: 409 })
    }
    throw e
  }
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
  if ('monthly_target' in body) {
    patch.monthly_target = body.monthly_target == null ? null : Number(body.monthly_target)
  }
  if (typeof body.is_pool_member === 'boolean') patch.is_pool_member = body.is_pool_member
  if (typeof body.active === 'boolean') patch.active = body.active

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: 'no fields to update' }, { status: 400 })
  }

  try {
    const [updated] = await db
      .update(contributors)
      .set(patch)
      .where(eq(contributors.id, body.id))
      .returning()
    if (!updated) return Response.json({ error: 'Contributor not found' }, { status: 404 })
    return Response.json(updated)
  } catch (e) {
    if (e instanceof Error && /unique|duplicate/i.test(e.message)) {
      return Response.json({ error: 'Another contributor already has that name' }, { status: 409 })
    }
    throw e
  }
}

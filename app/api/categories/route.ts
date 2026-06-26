// app/api/categories/route.ts — admin-managed category list used by the Send
// form's category chips and the budgets screen.
//
//   GET    /api/categories                 → all categories, each with `in_use`
//          /api/categories?active_only=true → active categories only (for chips)
//   POST   create a category   { name }
//   PATCH  update a category   { id, name?, active? }
//   DELETE remove a category   ?id=   (blocked when still referenced)
//
// sends.category and budgets.category reference categories by NAME (text), not
// by FK. A category that is still referenced cannot be hard-deleted — deactivate
// it (active = false) instead so historical rows keep their label.
import { db } from '@/lib/db'
import { categories } from '@/lib/schema'
import { eq, sql } from 'drizzle-orm'
import type { NextRequest } from 'next/server'

// How many sends + budgets reference a category by name. Used to guard deletes.
async function referenceCount(name: string): Promise<number> {
  const rows = (await db.execute(sql`
    select
      (select count(*) from sends   where category = ${name}) +
      (select count(*) from budgets where category = ${name}) as count
  `)) as unknown as { count: string }[]
  return Number(rows[0]?.count ?? 0)
}

export async function GET(req: NextRequest) {
  const activeOnly = req.nextUrl.searchParams.get('active_only') === 'true'

  // `in_use` lets the admin UI disable the delete action for referenced rows.
  const rows = (await db.execute(sql`
    select
      c.id,
      c.name,
      c.active,
      (exists(select 1 from sends   s where s.category = c.name)
       or exists(select 1 from budgets b where b.category = c.name)) as in_use
    from categories c
    ${activeOnly ? sql`where c.active = true` : sql``}
    order by c.name
  `)) as unknown as { id: string; name: string; active: boolean; in_use: boolean }[]

  return Response.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json()
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return Response.json({ error: 'name is required' }, { status: 400 })

  try {
    const [created] = await db.insert(categories).values({ name }).returning()
    return Response.json(created, { status: 201 })
  } catch (e) {
    if (e instanceof Error && /unique|duplicate/i.test(e.message)) {
      return Response.json({ error: `Category "${name}" already exists` }, { status: 409 })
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
  if (typeof body.active === 'boolean') patch.active = body.active

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: 'no fields to update' }, { status: 400 })
  }

  try {
    const [updated] = await db
      .update(categories)
      .set(patch)
      .where(eq(categories.id, body.id))
      .returning()
    if (!updated) return Response.json({ error: 'Category not found' }, { status: 404 })
    return Response.json(updated)
  } catch (e) {
    if (e instanceof Error && /unique|duplicate/i.test(e.message)) {
      return Response.json({ error: 'Another category already has that name' }, { status: 409 })
    }
    throw e
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return Response.json({ error: 'id is required' }, { status: 400 })

  const [cat] = await db.select().from(categories).where(eq(categories.id, id))
  if (!cat) return Response.json({ error: 'Category not found' }, { status: 404 })

  const refs = await referenceCount(cat.name)
  if (refs > 0) {
    return Response.json(
      { error: `"${cat.name}" is used by ${refs} record(s); deactivate it instead of deleting.` },
      { status: 409 }
    )
  }

  const [deleted] = await db.delete(categories).where(eq(categories.id, id)).returning()
  return Response.json({ ok: true, id: deleted.id })
}

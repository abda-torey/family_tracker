// app/api/recipients/route.ts — GET active recipients for the send-form chips.
import { db } from '@/lib/db'
import { recipients } from '@/lib/schema'
import { asc, eq } from 'drizzle-orm'

export async function GET() {
  const rows = await db
    .select()
    .from(recipients)
    .where(eq(recipients.active, true))
    .orderBy(asc(recipients.name))

  return Response.json(rows)
}

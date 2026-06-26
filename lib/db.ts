// lib/db.ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined
}

// Limit the connection pool size to 1 to survive aggressive Next.js dev server reloads
const conn = globalForDb.conn ?? postgres(process.env.DATABASE_URL!, { max: 1 })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.conn = conn
}

export const db = drizzle(conn, { schema })
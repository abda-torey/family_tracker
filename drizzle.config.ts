// drizzle.config.ts
//   npx drizzle-kit generate   # generate SQL migration files
//   npx drizzle-kit migrate    # apply to Supabase
//
// Uses the direct Postgres connection (DATABASE_URL), not the pooler URL.
// Note: the materialised view, its unique index, and the refresh trigger are
// NOT managed here — create them manually in the Supabase SQL editor.
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './lib/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})

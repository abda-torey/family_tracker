// lib/supabase/server.ts — Supabase client for Server Components, Server
// Actions, and Route Handlers (read/refresh the session via the cookie store).
//
// Server-only: it imports `cookies` from 'next/headers', so it must NEVER be
// imported by a 'use client' component. The proxy uses its own req/res-based
// client instead — `cookies()` is not the right primitive there.
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createServerComponentClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // setAll was called from a Server Component, which cannot write
            // cookies. Safe to ignore — proxy.ts handles session refresh
            // and cookie propagation on every request before this runs.
          }
        },
      },
    }
  )
}

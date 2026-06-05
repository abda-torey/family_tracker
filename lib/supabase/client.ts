// lib/supabase/client.ts — Supabase client for the BROWSER / 'use client'
// components (login page, etc.).
//
// This file deliberately contains NO `next/headers` / `cookies` import. It is
// the only Supabase factory safe to pull into the client bundle — keeping the
// server-only `cookies()` import out of here is what prevents the login-page
// 500 that bundling the combined file caused.
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

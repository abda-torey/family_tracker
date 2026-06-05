// lib/supabase/admin.ts — service-role client for privileged server-side
// mutations. Uses SUPABASE_SERVICE_KEY, which bypasses row-level security, so
// this must NEVER be imported into client code.
//
// Note: PIN login (lib/pin-auth.ts) does NOT use this client — signInWithPassword
// authenticates on behalf of a user and requires the anon key, so pin-auth.ts
// keeps its own anon client.
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export const adminClient = createSupabaseClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
)

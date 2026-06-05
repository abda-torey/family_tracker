// lib/pin-auth.ts
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Standard anon-key client — correct for signInWithPassword which authenticates
// on behalf of the user (not an admin action, so service key is wrong here)
const supabase = createSupabaseClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// .trim() guards against trailing whitespace / a stray CRLF (\r) sneaking in
// from a .env file saved with Windows line endings — that once made every PIN
// comparison fail ("5678" !== "5678\r"). These values are plain digit strings
// (and an internal password) with no meaningful whitespace, so trimming is safe.
const USERS = {
  abda:  { email: 'abda@family.app',  pin: process.env.PIN_ABDA?.trim()  },
  abdul: { email: 'abdul@family.app', pin: process.env.PIN_ABDUL?.trim() },
  dara:  { email: 'dara@family.app',  pin: process.env.PIN_DARA?.trim()  },
} as const

export type UserId = keyof typeof USERS

export async function verifyPin(userId: UserId, pin: string) {
  const user = USERS[userId]
  if (pin !== user.pin) return { ok: false }
  const { data, error } = await supabase.auth.signInWithPassword({
    email:    user.email,
    password: process.env.SUPABASE_USER_PASSWORD?.trim() ?? '',
  })
  if (error) return { ok: false }
  return { ok: true, session: data.session }
}

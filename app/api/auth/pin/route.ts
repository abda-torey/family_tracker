// app/api/auth/pin/route.ts — POST: verify a 4-digit PIN, return a Supabase session.
//
// The client stores the returned session via supabase.auth.setSession(); the
// proxy then sees the session cookie on every subsequent request.
import { verifyPin, type UserId } from '@/lib/pin-auth'

export async function POST(req: Request) {
  const { userId, pin } = await req.json()

  if (typeof userId !== 'string' || typeof pin !== 'string') {
    return Response.json({ error: 'userId and pin are required' }, { status: 400 })
  }
  if (!['abda', 'abdul', 'dara'].includes(userId)) {
    return Response.json({ error: 'Unknown user' }, { status: 400 })
  }

  const result = await verifyPin(userId as UserId, pin)
  if (!result.ok) {
    return Response.json({ error: 'Invalid PIN' }, { status: 401 })
  }

  // Return the session — the client persists it via supabase.auth.setSession()
  return Response.json({ session: result.session })
}

// proxy.ts — protect all routes except /login.
//
// In Next.js 16 the `middleware` file convention is deprecated and renamed to
// `proxy` (the file AND the exported function). Proxy always runs on the
// Node.js runtime — the `runtime` config option is not available here.
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: { headers: req.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(cookiesToSet) {
          // A. Write refreshed token into the request so downstream Server
          //    Components and Route Handlers see it on this same request cycle
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value))

          // B. Re-instantiate the response with the updated request headers
          //    — without this, the downstream headers still carry stale cookies
          res = NextResponse.next({ request: { headers: req.headers } })

          // C. Set cookies on the outgoing response so the browser updates them
          cookiesToSet.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Calling getSession() triggers the token refresh when needed;
  // the setAll above ensures the new token propagates correctly
  const { data: { session } } = await supabase.auth.getSession()

  // Public paths skip the session check. /api/auth/pin must be here: it's the
  // endpoint that *creates* the session, so it's hit while unauthenticated —
  // redirecting it to /login would return HTML the client tries to parse as JSON.
  const isPublicPath =
    req.nextUrl.pathname.startsWith('/login') ||
    req.nextUrl.pathname.startsWith('/api/auth/pin')

  if (!session && !isPublicPath) {
    return NextResponse.redirect(new URL('/login', req.url))
  }
  return res
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }

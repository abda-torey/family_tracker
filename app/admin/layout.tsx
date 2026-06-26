// app/admin/layout.tsx — admin area shell.
//
// Access control: BOTH the view and the side-navigation are restricted to the
// single admin account (abda@family.app). The proxy already guarantees an
// authenticated session for every non-/login route; this layer adds the email
// check on top. A non-admin session is redirected to the home dashboard, so the
// AdminNav rendered below is never delivered to anyone else.
//
// This is an authorization gate on the data-management UI only — it is entirely
// separate from the PIN authentication layer (lib/pin-auth.ts), which maps the
// three operational users to Supabase sessions and must stay untouched.
import { redirect } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase/server'
import AdminNav from '@/components/AdminNav'

// Always evaluate the session at request time — never cache the gate.
export const dynamic = 'force-dynamic'

const ADMIN_EMAIL = 'abda@family.app'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerComponentClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user?.email !== ADMIN_EMAIL) redirect('/')

  return (
    <div className="flex flex-col gap-5 px-5 py-6">
      <header>
        <h1 className="text-xl font-bold text-gray-900">Admin</h1>
        <p className="text-sm text-gray-500">Manage contributors, categories &amp; recipients</p>
      </header>
      <AdminNav />
      <div>{children}</div>
    </div>
  )
}

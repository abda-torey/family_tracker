'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import UserPicker, { type User } from '@/components/UserPicker'
import PinKeypad from '@/components/PinKeypad'

const USERS: User[] = [
  { id: 'abda', initials: 'AB', name: 'Abda', location: 'Nairobi' },
  { id: 'abdul', initials: 'AL', name: 'Abdul', location: 'Dublin' },
  { id: 'dara', initials: 'DA', name: 'Dara', location: 'US' },
]

export default function LoginPage() {
  const [selected, setSelected] = useState<User | null>(null)

  // Browser client — used to persist the session returned by /api/auth/pin
  const supabase = createClient()

  // Returns true on success (and navigates), false on a wrong PIN so the
  // keypad can flash red and let the user retry.
  async function handleSubmit(pin: string): Promise<boolean> {
    if (!selected) return false

    const res = await fetch('/api/auth/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: selected.id, pin }),
    })
    if (!res.ok) return false

    const { session } = await res.json()
    await supabase.auth.setSession(session)
    window.location.href = '/'
    return true
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gray-50 px-6 py-10">
      {!selected ? (
        <UserPicker users={USERS} onSelect={(id) => setSelected(USERS.find((u) => u.id === id)!)} />
      ) : (
        <div className="flex w-full max-w-xs flex-col items-center">
          {/* Back to the user picker — clears selection and PIN (keypad remounts) */}
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mb-8 flex items-center gap-1 self-start text-sm text-gray-500 transition-colors hover:text-primary"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>

          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-semibold text-white">
            {selected.initials}
          </span>
          <h1 className="mt-4 mb-1 text-xl font-semibold text-gray-900">Hi, {selected.name}</h1>
          <p className="mb-8 text-sm text-gray-500">Enter your 4-digit PIN</p>

          {/* key forces a fresh keypad (cleared state) when switching users */}
          <PinKeypad key={selected.id} onSubmit={handleSubmit} />

          <p className="mt-10 text-xs text-gray-400">Stay signed in for 30 days</p>
        </div>
      )}
    </main>
  )
}

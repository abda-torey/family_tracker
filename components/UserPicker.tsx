'use client'

// UserPicker — first step of the PIN login flow. Three avatar cards, one per
// sibling. Tapping a card hands its id back to the login page, which then
// reveals the PIN keypad.

export type User = {
  id: 'abda' | 'abdul' | 'dara'
  initials: string
  name: string
  location: string
}

export default function UserPicker({
  users,
  onSelect,
}: {
  users: User[]
  onSelect: (id: User['id']) => void
}) {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold text-gray-900 text-center">Who&apos;s this?</h1>
      <p className="mt-1 mb-8 text-center text-gray-500">Tap your name to sign in</p>

      <div className="flex flex-col gap-3">
        {users.map((user) => (
          <button
            key={user.id}
            type="button"
            onClick={() => onSelect(user.id)}
            className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 text-left transition-colors hover:border-primary hover:bg-light active:scale-[0.99]"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-white">
              {user.initials}
            </span>
            <span className="flex-1">
              <span className="block text-lg font-medium text-gray-900">{user.name}</span>
              <span className="block text-sm text-gray-500">{user.location}</span>
            </span>
            <svg
              className="h-5 w-5 text-gray-300 transition-colors group-hover:text-primary"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M7 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}

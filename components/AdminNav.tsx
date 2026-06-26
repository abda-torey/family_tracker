'use client'

// AdminNav — sub-navigation between the three admin management screens.
// Rendered only inside app/admin/layout.tsx, which itself only renders for the
// admin account, so this nav is never shown to non-admin sessions.
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/admin/contributors', label: 'Contributors' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/recipients', label: 'Recipients' },
]

export default function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="flex gap-2 overflow-x-auto">
      {LINKS.map((l) => {
        const active = pathname.startsWith(l.href)
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              active
                ? 'border-primary bg-primary text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:border-primary'
            }`}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}

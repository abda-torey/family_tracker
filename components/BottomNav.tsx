'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

// BottomNav — fixed-to-bottom tab bar (Home · Contribute · Send · Reports).
// Sticky inside the 430px app shell so it stays within the phone-width column.
// Hidden on /login (no nav before sign-in).

type Tab = { href: string; label: string; icon: React.ReactNode }

const TABS: Tab[] = [
  {
    href: '/',
    label: 'Home',
    icon: (
      <path d="M3 10.5L12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    href: '/contribute',
    label: 'Contribute',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v10M7 12h10" strokeLinecap="round" />
      </>
    ),
  },
  {
    href: '/send',
    label: 'Send',
    icon: <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    href: '/reports',
    label: 'Reports',
    icon: (
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
]

export default function BottomNav() {
  const pathname = usePathname()
  if (pathname.startsWith('/login')) return null

  return (
    <nav className="sticky bottom-0 z-10 grid grid-cols-4 border-t border-gray-200 bg-white/95 backdrop-blur">
      {TABS.map((tab) => {
        const active = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center gap-1 py-2.5 text-xs transition-colors ${
              active ? 'text-primary' : 'text-gray-400'
            }`}
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              {tab.icon}
            </svg>
            <span className={active ? 'font-medium' : ''}>{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

// MonthSelector — horizontal strip of recent months at the top of the Home
// dashboard. Selecting a month updates the ?month= query param; the server
// component re-reads it and refetches. Values are canonical first-of-month
// dates ('YYYY-MM-01') so date_trunc in the queries lines up.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function monthValue(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

// Last 12 months, newest first.
function recentMonths(): { value: string; label: string; year: number }[] {
  const today = new Date()
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
    return { value: monthValue(d), label: MONTHS[d.getMonth()], year: d.getFullYear() }
  })
}

export default function MonthSelector({ selected }: { selected: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const months = recentMonths()

  // Normalise selected to first-of-month so it matches the generated values.
  const selectedValue = selected.slice(0, 7) + '-01'

  function pick(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('month', value)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {months.map((m) => {
        const active = m.value === selectedValue
        return (
          <button
            key={m.value}
            type="button"
            onClick={() => pick(m.value)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              active ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {m.label} {String(m.year).slice(2)}
          </button>
        )
      })}
    </div>
  )
}

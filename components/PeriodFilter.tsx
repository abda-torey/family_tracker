'use client'

// PeriodFilter — the two always-visible dropdowns (Year, Month) shared by the
// reports page and both profile pages. Values are controlled strings:
// year ∈ {'all','2024','2025','2026'}, month ∈ {'all','1'..'12'}.
const YEARS = ['2024', '2025', '2026']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const SELECT =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-primary'

export default function PeriodFilter({
  year,
  month,
  onYear,
  onMonth,
}: {
  year: string
  month: string
  onYear: (v: string) => void
  onMonth: (v: string) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <select value={year} onChange={(e) => onYear(e.target.value)} className={SELECT} aria-label="Year">
        <option value="all">All years</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <select value={month} onChange={(e) => onMonth(e.target.value)} className={SELECT} aria-label="Month">
        <option value="all">All months</option>
        {MONTHS.map((m, i) => (
          <option key={m} value={String(i + 1)}>
            {m}
          </option>
        ))}
      </select>
    </div>
  )
}

'use client'

import { useState } from 'react'

// ExportCsvButton — downloads the full sends list for a year as CSV, one row
// per transaction. Fetches GET /api/sends?year=YYYY on click (no data is held
// until the user asks for it) and builds the file in the browser via Blob.

type SendRow = {
  date: string
  recipient_name: string | null
  category: string
  amount_usd: string | number
  via: string | null
  out_of_pool: boolean
  funded_by: string | null
  note: string | null
  logged_by: string | null
}

// Header order matches the requested column spec.
const COLUMNS: { header: string; value: (s: SendRow) => unknown }[] = [
  { header: 'date', value: (s) => s.date },
  { header: 'recipient', value: (s) => s.recipient_name },
  { header: 'category', value: (s) => s.category },
  { header: 'amount_usd', value: (s) => s.amount_usd },
  { header: 'via', value: (s) => s.via },
  { header: 'out_of_pool', value: (s) => s.out_of_pool },
  { header: 'funded_by', value: (s) => s.funded_by },
  { header: 'note', value: (s) => s.note },
  { header: 'logged_by', value: (s) => s.logged_by },
]

function csvCell(value: unknown): string {
  const s = value == null ? '' : String(value)
  // Quote if the value contains a comma, quote, or newline; escape quotes.
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function ExportCsvButton({ year }: { year: number }) {
  const [busy, setBusy] = useState(false)

  async function handleExport() {
    setBusy(true)
    try {
      const res = await fetch(`/api/sends?year=${year}`)
      if (!res.ok) return
      const sends: SendRow[] = await res.json()

      const header = COLUMNS.map((c) => csvCell(c.header)).join(',')
      const body = sends.map((s) => COLUMNS.map((c) => csvCell(c.value(s))).join(',')).join('\n')
      const csv = `${header}\n${body}`

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `family-tracker-sends-${year}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {busy ? 'Exporting…' : 'Export CSV'}
    </button>
  )
}

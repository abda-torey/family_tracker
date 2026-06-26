'use client'

// Reports — filtered overview of money flow. Seven sections:
//   1. Period filters (year + month, always visible, refetch all on change)
//   2. Summary metrics (4 cards)
//   3. By category (sequential-teal horizontal bars)
//   4. Senders ranked list (Pool members / All senders) → /senders/[id]
//   5. Recipients ranked list → /recipients/[id]
// Design: 3-colour (teal / amber / gray), 0.5px borders, no shadows, one accent
// (teal) per view. Senders and recipients are visually distinct — senders are
// teal circles ranked by money OUT, recipients are gray squares ranked by money IN.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtUsd } from '@/lib/utils'
import Avatar from '@/components/Avatar'
import MetricCard from '@/components/MetricCard'
import CategoryBars from '@/components/CategoryBars'
import PeriodFilter from '@/components/PeriodFilter'

type Summary = { totalSent: number; totalContributed: number; poolBalance: number; outOfPoolTotal: number }
type Category = { category: string; total: number }
type Sender = { id: string; name: string; isPoolMember: boolean; total: number; txCount: number }
type Recipient = { id: string; name: string; role: string | null; location: string | null; total: number; txCount: number }

export default function ReportsPage() {
  const [year, setYear] = useState('all')
  const [month, setMonth] = useState('all')
  const [senderTab, setSenderTab] = useState<'pool' | 'all'>('all')

  const [summary, setSummary] = useState<Summary | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [senders, setSenders] = useState<Sender[]>([])
  const [recipients, setRecipients] = useState<Recipient[]>([])

  const period = `year=${year}&month=${month}`

  // Summary + categories + recipients refetch whenever the period changes.
  useEffect(() => {
    let active = true
    fetch(`/api/reports/summary?${period}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => active && setSummary(d))
      .catch(() => {})
    fetch(`/api/reports/by-category?${period}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => active && setCategories(d))
      .catch(() => {})
    fetch(`/api/reports/recipients?${period}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => active && setRecipients(d))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [period])

  // Senders also depend on the Pool/All tab.
  useEffect(() => {
    let active = true
    fetch(`/api/reports/senders?${period}&pool_only=${senderTab === 'pool'}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => active && setSenders(d))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [period, senderTab])

  return (
    <div className="flex flex-col gap-7 px-5 py-6">
      <h1 className="text-xl font-bold text-gray-900">Reports</h1>

      {/* 1 — Filters */}
      <PeriodFilter year={year} month={month} onYear={setYear} onMonth={setMonth} />

      {/* 2 — Summary metrics */}
      <div className="grid grid-cols-2 gap-3">
        <MetricCard label="Total sent" value={fmtUsd(summary?.totalSent ?? 0)} />
        <MetricCard label="Total contributed" value={fmtUsd(summary?.totalContributed ?? 0)} sub="Pool deposits" />
        <MetricCard
          label="Pool balance"
          value={fmtUsd(summary?.poolBalance ?? 0)}
          sub="Closing"
          tone={(summary?.poolBalance ?? 0) < 0 ? 'text-warn' : 'text-primary'}
        />
        <MetricCard label="Out of pool" value={fmtUsd(summary?.outOfPoolTotal ?? 0)} />
      </div>

      {/* 3 — By category */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">By category</h2>
        <CategoryBars rows={categories} />
      </section>

      {/* 4 — Senders */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-500">Senders</h2>
          <div className="flex rounded-full bg-gray-100 p-0.5 text-xs font-medium">
            {(['pool', 'all'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSenderTab(t)}
                className={`rounded-full px-3 py-1 transition-colors ${
                  senderTab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                }`}
              >
                {t === 'pool' ? 'Pool members' : 'All senders'}
              </button>
            ))}
          </div>
        </div>

        {senders.length === 0 ? (
          <p className="text-sm text-gray-400">No senders in this period.</p>
        ) : (
          <div className="border-t border-gray-100">
            {senders.map((s) => (
              <Link
                key={s.id}
                href={`/senders/${s.id}`}
                className="flex h-11 items-center gap-3 border-b border-gray-100 transition-colors hover:bg-gray-50"
              >
                <Avatar name={s.name} variant="sender" />
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate text-sm font-medium text-gray-900">{s.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      s.isPoolMember ? 'bg-light text-primary' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {s.isPoolMember ? 'Pool member' : 'Occasional'}
                  </span>
                </div>
                <div className="shrink-0 text-right leading-tight">
                  <p className="text-sm font-semibold text-gray-900">{fmtUsd(s.total)}</p>
                  <p className="text-[11px] text-gray-400">↑ {s.txCount} sent</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 5 — Recipients */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-gray-500">Recipients</h2>
        {recipients.length === 0 ? (
          <p className="text-sm text-gray-400">No recipients in this period.</p>
        ) : (
          <div className="border-t border-gray-100">
            {recipients.map((r) => (
              <Link
                key={r.id}
                href={`/recipients/${r.id}`}
                className="flex h-11 items-center gap-3 border-b border-gray-100 transition-colors hover:bg-gray-50"
              >
                <Avatar name={r.name} variant="recipient" />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-medium text-gray-900">{r.name}</p>
                  <p className="truncate text-[11px] text-gray-400">
                    {[r.role, r.location].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <div className="shrink-0 text-right leading-tight">
                  <p className="text-sm font-semibold text-gray-900">{fmtUsd(r.total)}</p>
                  <p className="text-[11px] text-gray-400">↓ {r.txCount} received</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

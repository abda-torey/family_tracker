'use client'

// Recipient profile — one recipient's incoming money: every send addressed to
// them. Header · period filters · 4 metric cards · sequential-teal category bars
// · newest-first transaction list with a "Pool" / "Out-of-pool" badge per row.
// Mirrors the sender profile, filtered by recipient_id instead of contributor.
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { fmtUsd, fmtDate } from '@/lib/utils'
import Avatar from '@/components/Avatar'
import MetricCard from '@/components/MetricCard'
import CategoryBars from '@/components/CategoryBars'
import PeriodFilter from '@/components/PeriodFilter'

type Tx = { date: string; category: string; amount: number; outOfPool: boolean; funder: string | null; via: string | null }
type RecipientSummary = {
  id: string
  name: string
  role: string | null
  location: string | null
  total: number
  txCount: number
  largest: number
  latest: string | null
  byCategory: { category: string; total: number }[]
  transactions: Tx[]
}

export default function RecipientProfilePage() {
  const params = useParams<{ id: string }>()
  const id = params.id

  const [year, setYear] = useState('all')
  const [month, setMonth] = useState('all')
  const [data, setData] = useState<RecipientSummary | null>(null)
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound'>('loading')

  useEffect(() => {
    let active = true
    fetch(`/api/recipients/${id}/summary?year=${year}&month=${month}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not found'))))
      .then((d) => {
        if (!active) return
        setData(d)
        setStatus('ok')
      })
      .catch(() => active && setStatus('notfound'))
    return () => {
      active = false
    }
  }, [id, year, month])

  const subtitle = data ? [data.role, data.location].filter(Boolean).join(' · ') || '—' : ''

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <Link href="/reports" className="text-sm font-medium text-primary">
        ← Reports
      </Link>

      {status === 'notfound' ? (
        <p className="text-sm text-gray-400">Recipient not found.</p>
      ) : (
        <>
          {/* Header */}
          <header className="flex items-center gap-3">
            <Avatar name={data?.name ?? '?'} variant="recipient" size="lg" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">{data?.name ?? '…'}</h1>
              {data && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
            </div>
          </header>

          <PeriodFilter year={year} month={month} onYear={setYear} onMonth={setMonth} />

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard label="Total received" value={fmtUsd(data?.total ?? 0)} />
            <MetricCard label="Transactions" value={String(data?.txCount ?? 0)} />
            <MetricCard label="Largest single send" value={fmtUsd(data?.largest ?? 0)} />
            <MetricCard label="Most recent" value={fmtDate(data?.latest)} />
          </div>

          {/* Category breakdown */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-500">By category</h2>
            <CategoryBars rows={data?.byCategory ?? []} />
          </section>

          {/* Transactions */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-500">Transactions</h2>
            {!data || data.transactions.length === 0 ? (
              <p className="text-sm text-gray-400">No transactions in this period.</p>
            ) : (
              <div className="border-t border-gray-100">
                {data.transactions.map((t, i) => (
                  <div key={i} className="flex h-12 items-center gap-3 border-b border-gray-100">
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-sm font-medium text-gray-900">{t.category}</p>
                      <p className="truncate text-[11px] text-gray-400">
                        {fmtDate(t.date)}
                        {t.funder ? ` · from ${t.funder}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        t.outOfPool ? 'bg-gray-100 text-gray-500' : 'bg-light text-primary'
                      }`}
                    >
                      {t.outOfPool ? 'Out-of-pool' : 'Pool'}
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900">
                      {fmtUsd(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

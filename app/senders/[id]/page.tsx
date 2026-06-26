'use client'

// Sender profile — one contributor's outgoing money: pool deposits + the
// out-of-pool sends they funded, unified. Header · period filters · 4 metric
// cards · sequential-teal category bars · newest-first transaction list with a
// "Pool deposit" / "Out-of-pool" badge per row. Mirrors the recipient profile.
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { fmtUsd, fmtDate } from '@/lib/utils'
import Avatar from '@/components/Avatar'
import MetricCard from '@/components/MetricCard'
import CategoryBars from '@/components/CategoryBars'
import PeriodFilter from '@/components/PeriodFilter'

type Tx = { date: string; kind: string; category: string; amount: number; counterparty: string | null }
type SenderSummary = {
  id: string
  name: string
  isPoolMember: boolean
  total: number
  txCount: number
  largest: number
  latest: string | null
  byCategory: { category: string; total: number }[]
  transactions: Tx[]
}

export default function SenderProfilePage() {
  const params = useParams<{ id: string }>()
  const id = params.id

  const [year, setYear] = useState('all')
  const [month, setMonth] = useState('all')
  const [data, setData] = useState<SenderSummary | null>(null)
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound'>('loading')

  useEffect(() => {
    let active = true
    fetch(`/api/senders/${id}/summary?year=${year}&month=${month}`)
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

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <Link href="/reports" className="text-sm font-medium text-primary">
        ← Reports
      </Link>

      {status === 'notfound' ? (
        <p className="text-sm text-gray-400">Sender not found.</p>
      ) : (
        <>
          {/* Header */}
          <header className="flex items-center gap-3">
            <Avatar name={data?.name ?? '?'} variant="sender" size="lg" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">{data?.name ?? '…'}</h1>
              {data && (
                <span
                  className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    data.isPoolMember ? 'bg-light text-primary' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {data.isPoolMember ? 'Pool member' : 'Occasional sender'}
                </span>
              )}
            </div>
          </header>

          <PeriodFilter year={year} month={month} onYear={setYear} onMonth={setMonth} />

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard label="Total sent" value={fmtUsd(data?.total ?? 0)} />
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
                {data.transactions.map((t, i) => {
                  const isDeposit = t.kind === 'Pool deposit'
                  return (
                    <div key={i} className="flex h-12 items-center gap-3 border-b border-gray-100">
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {isDeposit ? 'Into pool' : t.counterparty ?? '—'}
                        </p>
                        <p className="truncate text-[11px] text-gray-400">
                          {fmtDate(t.date)} · {t.category}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isDeposit ? 'bg-light text-primary' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {isDeposit ? 'Pool deposit' : 'Out-of-pool'}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900">
                        {fmtUsd(t.amount)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

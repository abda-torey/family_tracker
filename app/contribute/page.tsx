'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { fmtUsd, toNum } from '@/lib/utils'

const METHODS = ['TapTap', 'Bank transfer', 'Wise'] as const
const DEFAULT_TARGET = 1100

type Contributor = { id: string; name: string; monthly_target: string | number | null }

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function monthStart() {
  return todayIso().slice(0, 7) + '-01'
}

export default function ContributePage() {
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [contributors, setContributors] = useState<Contributor[]>([])
  const [contributor, setContributor] = useState<string | null>(null)
  const [date, setDate] = useState(todayIso())
  const [method, setMethod] = useState<string>('TapTap')
  const [note, setNote] = useState('')
  const [paidSoFar, setPaidSoFar] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Only pool members can deposit into the pool.
  useEffect(() => {
    let cancelled = false
    fetch('/api/contributors?pool_only=true')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Contributor[]) => !cancelled && setContributors(rows))
      .catch(() => !cancelled && setContributors([]))
    return () => {
      cancelled = true
    }
  }, [])

  // Pull the selected sibling's contributions for the current month so the
  // running-total bar reflects what they've already deposited.
  useEffect(() => {
    if (!contributor) return
    let cancelled = false
    fetch(`/api/contributions?contributor=${encodeURIComponent(contributor)}&month=${monthStart()}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: { amount_usd: string }[]) => {
        if (cancelled) return
        setPaidSoFar(rows.reduce((sum, r) => sum + Number(r.amount_usd), 0))
      })
      .catch(() => !cancelled && setPaidSoFar(0))
    return () => {
      cancelled = true
    }
  }, [contributor])

  const amountNum = Number(amount) || 0
  // Use the selected member's own monthly_target; fall back to the default.
  const selectedTarget =
    toNum(contributors.find((c) => c.name === contributor)?.monthly_target) || DEFAULT_TARGET
  const projected = paidSoFar + amountNum
  const pct = Math.min((projected / selectedTarget) * 100, 100)
  const remaining = Math.max(selectedTarget - projected, 0)
  const met = projected >= selectedTarget
  const canSave = !!contributor && amountNum > 0 && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    setError('')
    const res = await fetch('/api/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, contributor, amount_usd: amountNum, method, note: note || null }),
    })
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: 'Could not save' }))
      setError(error ?? 'Could not save')
      setSaving(false)
      return
    }
    router.push('/')
  }

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <h1 className="text-xl font-bold text-gray-900">Log a contribution</h1>

      {/* Large centred amount */}
      <div className="flex flex-col items-center py-4">
        <div className="flex items-center text-5xl font-bold text-gray-900">
          <span className="mr-1 text-3xl text-gray-400">$</span>
          <input
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-44 bg-transparent text-center outline-none placeholder:text-gray-300"
          />
        </div>
      </div>

      {/* Who is depositing */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Who is depositing?</p>
        <div className="flex gap-2">
          {contributors.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setContributor(c.name)}
              className={`flex-1 rounded-full border px-4 py-3 font-medium transition-colors ${
                contributor === c.name
                  ? 'border-primary bg-primary text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-primary'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Running total check */}
      {contributor && (
        <div className="rounded-2xl bg-light p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-gray-700">{contributor}&apos;s month</span>
            <span className="text-gray-600">
              {fmtUsd(projected)} of {fmtUsd(selectedTarget)}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <p className={`mt-2 text-sm font-medium ${met ? 'text-primary' : 'text-warn'}`}>
            {met ? '✓ Target met for this month' : `Short by ${fmtUsd(remaining)}`}
          </p>
        </div>
      )}

      {/* Date + Method */}
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-700">Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-700">Method</span>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Optional note */}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-gray-700">Note (optional)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. June share"
          className="rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300"
        />
      </label>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* Save — tap only */}
      <button
        type="button"
        onClick={save}
        disabled={!canSave}
        className="rounded-2xl bg-primary py-4 text-base font-semibold text-white transition-colors hover:bg-[#178a66] disabled:opacity-40"
      >
        {saving ? 'Saving…' : 'Save contribution'}
      </button>
    </div>
  )
}

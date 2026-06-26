'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import OutOfPoolToggle from '@/components/OutOfPoolToggle'

// Fallback used only if the categories table is empty/unreachable (e.g. before
// the categories table has been populated) — the chips are normally discovered
// dynamically from /api/categories.
const DEFAULT_CATEGORIES = ['Monthly bill', 'School fees', 'Medical', 'Charity', 'Emergency', 'Business']
const VIAS = ['TapTap', 'Bank transfer', 'M-Pesa'] as const

type Recipient = { id: string; name: string; role: string | null; location: string | null }
type Contributor = { id: string; name: string }

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function SendPage() {
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [recipientId, setRecipientId] = useState<string | null>(null)
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES)
  const [category, setCategory] = useState<string | null>(null)
  const [outOfPool, setOutOfPool] = useState(false)
  const [contributors, setContributors] = useState<Contributor[]>([])
  const [fundedById, setFundedById] = useState<string | null>(null)
  const [date, setDate] = useState(todayIso())
  const [via, setVia] = useState<string>('TapTap')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Active recipients populate the recipient chips; all active contributors
  // populate the out-of-pool funder chips.
  useEffect(() => {
    let cancelled = false
    fetch('/api/recipients')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Recipient[]) => !cancelled && setRecipients(rows))
      .catch(() => !cancelled && setRecipients([]))
    fetch('/api/contributors')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Contributor[]) => !cancelled && setContributors(rows))
      .catch(() => !cancelled && setContributors([]))
    // Active categories drive the category chips; keep the fallback if none exist.
    fetch('/api/categories?active_only=true')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: { name: string }[]) => {
        if (cancelled || rows.length === 0) return
        setCategories(rows.map((c) => c.name))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // Turning the toggle off clears the funder so it never carries over.
  function handleToggle(next: boolean) {
    setOutOfPool(next)
    if (!next) setFundedById(null)
  }

  const amountNum = Number(amount) || 0
  const canSave =
    !!recipientId &&
    !!category &&
    amountNum > 0 &&
    (!outOfPool || !!fundedById) &&
    !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    setError('')
    // Send both the funder id (new) and the name (legacy funded_by text, kept
    // for backward compatibility with the reports queries).
    const funderName = contributors.find((c) => c.id === fundedById)?.name ?? null
    const res = await fetch('/api/sends', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date,
        recipient_id: recipientId,
        category,
        amount_usd: amountNum,
        via,
        note: note || null,
        out_of_pool: outOfPool,
        funded_by_id: outOfPool ? fundedById : null,
        funded_by: outOfPool ? funderName : null,
      }),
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
      <h1 className="text-xl font-bold text-gray-900">Log a send</h1>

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

      {/* Recipient chips */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Recipient</p>
        {recipients.length === 0 ? (
          <p className="text-sm text-gray-400">No active recipients.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recipients.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRecipientId(r.id)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  recipientId === r.id
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-primary'
                }`}
              >
                {r.name}
                {r.role ? <span className="ml-1 opacity-70">· {r.role}</span> : null}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category chips */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Category</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                category === c
                  ? 'border-primary bg-primary text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-primary'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Out-of-pool toggle + funder chips */}
      <OutOfPoolToggle
        outOfPool={outOfPool}
        onToggle={handleToggle}
        contributors={contributors}
        fundedById={fundedById}
        onFundedByChange={setFundedById}
      />

      {/* Date + Via */}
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
          <span className="text-sm font-medium text-gray-700">Via</span>
          <select
            value={via}
            onChange={(e) => setVia(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary"
          >
            {VIAS.map((v) => (
              <option key={v} value={v}>
                {v}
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
          placeholder="e.g. July rent"
          className="rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300"
        />
      </label>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <button
        type="button"
        onClick={save}
        disabled={!canSave}
        className="rounded-2xl bg-primary py-4 text-base font-semibold text-white transition-colors hover:bg-[#178a66] disabled:opacity-40"
      >
        {saving ? 'Saving…' : 'Save send'}
      </button>
    </div>
  )
}

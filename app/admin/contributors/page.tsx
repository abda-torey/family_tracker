'use client'

// Admin · Contributors — list every contributor, add new ones, edit name/target,
// and toggle active status. No hard deletes: deactivating preserves relational
// history (contributions.contributor_id / sends.funded_by_id).
import { useCallback, useEffect, useState } from 'react'
import { fmtUsd } from '@/lib/utils'
import Toggle from '@/components/Toggle'

type Contributor = {
  id: string
  name: string
  is_pool_member: boolean
  monthly_target: string | number | null
  active: boolean
}

export default function AdminContributorsPage() {
  const [rows, setRows] = useState<Contributor[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Add form
  const [newName, setNewName] = useState('')
  const [newTarget, setNewTarget] = useState('')

  // Inline edit
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editTarget, setEditTarget] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/contributors?all=true')
    if (!res.ok) {
      setError('Could not load contributors')
      return
    }
    setRows(await res.json())
  }, [])

  // Initial load — inline so setState runs in an async callback, not synchronously.
  useEffect(() => {
    let active = true
    fetch('/api/contributors?all=true')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data) => active && setRows(data))
      .catch(() => active && setError('Could not load contributors'))
    return () => {
      active = false
    }
  }, [])

  async function add() {
    const name = newName.trim()
    if (!name || busy) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/contributors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        monthly_target: newTarget.trim() === '' ? null : Number(newTarget),
      }),
    })
    setBusy(false)
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not add contributor')
      return
    }
    setNewName('')
    setNewTarget('')
    load()
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setError('')
    const res = await fetch('/api/contributors', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    })
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not update contributor')
      return false
    }
    await load()
    return true
  }

  function startEdit(row: Contributor) {
    setEditingId(row.id)
    setEditName(row.name)
    setEditTarget(row.monthly_target == null ? '' : String(row.monthly_target))
  }

  async function saveEdit() {
    if (!editingId) return
    const ok = await patch(editingId, {
      name: editName.trim(),
      monthly_target: editTarget.trim() === '' ? null : Number(editTarget),
    })
    if (ok) setEditingId(null)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Add contributor */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium text-gray-700">Add contributor</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name"
            className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300"
          />
          <input
            type="number"
            inputMode="decimal"
            value={newTarget}
            onChange={(e) => setNewTarget(e.target.value)}
            placeholder="Monthly target (optional)"
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300 sm:w-52"
          />
          <button
            type="button"
            onClick={add}
            disabled={!newName.trim() || busy}
            className="rounded-xl bg-primary px-4 py-2.5 font-semibold text-white transition-colors hover:bg-[#178a66] disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* List */}
      <div className="flex flex-col gap-2">
        {rows.map((row) => {
          const editing = editingId === row.id
          return (
            <div
              key={row.id}
              className={`rounded-2xl border bg-white p-4 ${row.active ? 'border-gray-200' : 'border-gray-200 opacity-60'}`}
            >
              {editing ? (
                <div className="flex flex-col gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-primary"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    value={editTarget}
                    onChange={(e) => setEditTarget(e.target.value)}
                    placeholder="Monthly target (blank = none)"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveEdit}
                      disabled={!editName.trim()}
                      className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">{row.name}</p>
                    <p className="text-sm text-gray-500">
                      {row.monthly_target == null ? 'No target' : `${fmtUsd(row.monthly_target)} / mo`}
                      {row.is_pool_member ? ' · pool member' : ' · sender'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => startEdit(row)}
                      className="text-sm font-medium text-primary"
                    >
                      Edit
                    </button>
                    <Toggle
                      on={row.active}
                      onChange={(next) => patch(row.id, { active: next })}
                      label={`Active: ${row.name}`}
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {rows.length === 0 && <p className="text-sm text-gray-400">No contributors yet.</p>}
      </div>
    </div>
  )
}

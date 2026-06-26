'use client'

// Admin · Recipients — manage the people money is sent to. Add new recipients,
// edit name/role/location, and toggle active status (active recipients populate
// the Send form chips). No hard deletes — deactivate to preserve historical sends.
import { useCallback, useEffect, useState } from 'react'
import Toggle from '@/components/Toggle'

type Recipient = {
  id: string
  name: string
  role: string | null
  location: string | null
  active: boolean
}

const EMPTY = { name: '', role: '', location: '' }

export default function AdminRecipientsPage() {
  const [rows, setRows] = useState<Recipient[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState(EMPTY)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [edit, setEdit] = useState(EMPTY)

  const load = useCallback(async () => {
    const res = await fetch('/api/recipients?all=true')
    if (!res.ok) {
      setError('Could not load recipients')
      return
    }
    setRows(await res.json())
  }, [])

  // Initial load — inline so setState runs in an async callback, not synchronously.
  useEffect(() => {
    let active = true
    fetch('/api/recipients?all=true')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data) => active && setRows(data))
      .catch(() => active && setError('Could not load recipients'))
    return () => {
      active = false
    }
  }, [])

  async function add() {
    const name = form.name.trim()
    if (!name || busy) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/recipients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role: form.role, location: form.location }),
    })
    setBusy(false)
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not add recipient')
      return
    }
    setForm(EMPTY)
    load()
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setError('')
    const res = await fetch('/api/recipients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    })
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not update recipient')
      return false
    }
    await load()
    return true
  }

  function startEdit(row: Recipient) {
    setEditingId(row.id)
    setEdit({ name: row.name, role: row.role ?? '', location: row.location ?? '' })
  }

  async function saveEdit() {
    if (!editingId) return
    const ok = await patch(editingId, {
      name: edit.name.trim(),
      role: edit.role,
      location: edit.location,
    })
    if (ok) setEditingId(null)
  }

  const field =
    'rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300'

  return (
    <div className="flex flex-col gap-4">
      {/* Add recipient */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium text-gray-700">Add recipient</p>
        <div className="flex flex-col gap-2">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Name"
            className={field}
          />
          <div className="flex gap-2">
            <input
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              placeholder="Role (e.g. Mum)"
              className={`flex-1 ${field}`}
            />
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Location"
              className={`flex-1 ${field}`}
            />
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!form.name.trim() || busy}
            className="self-start rounded-xl bg-primary px-4 py-2.5 font-semibold text-white transition-colors hover:bg-[#178a66] disabled:opacity-40"
          >
            Add recipient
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
              className={`rounded-2xl border border-gray-200 bg-white p-4 ${row.active ? '' : 'opacity-60'}`}
            >
              {editing ? (
                <div className="flex flex-col gap-2">
                  <input
                    value={edit.name}
                    onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                    placeholder="Name"
                    className={field}
                  />
                  <div className="flex gap-2">
                    <input
                      value={edit.role}
                      onChange={(e) => setEdit({ ...edit, role: e.target.value })}
                      placeholder="Role"
                      className={`flex-1 ${field}`}
                    />
                    <input
                      value={edit.location}
                      onChange={(e) => setEdit({ ...edit, location: e.target.value })}
                      placeholder="Location"
                      className={`flex-1 ${field}`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveEdit}
                      disabled={!edit.name.trim()}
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
                      {[row.role, row.location].filter(Boolean).join(' · ') || '—'}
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
        {rows.length === 0 && <p className="text-sm text-gray-400">No recipients yet.</p>}
      </div>
    </div>
  )
}

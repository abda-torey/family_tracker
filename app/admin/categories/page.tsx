'use client'

// Admin · Categories — the source-of-truth option list for Send/Budget
// categories. Add, rename, toggle active. Delete is guarded: a category still
// referenced by any send or budget (by name) cannot be hard-deleted — the delete
// control is disabled with an explanation, and deactivation is used instead.
import { useCallback, useEffect, useState } from 'react'
import Toggle from '@/components/Toggle'

type Category = { id: string; name: string; active: boolean; in_use: boolean }

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<Category[]>([])
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/categories')
    if (!res.ok) {
      setError('Could not load categories')
      return
    }
    setRows(await res.json())
  }, [])

  // Initial load — inline so setState runs in an async callback, not synchronously.
  useEffect(() => {
    let active = true
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data) => active && setRows(data))
      .catch(() => active && setError('Could not load categories'))
    return () => {
      active = false
    }
  }, [])

  async function add() {
    const name = newName.trim()
    if (!name || busy) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    setBusy(false)
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not add category')
      return
    }
    setNewName('')
    load()
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setError('')
    const res = await fetch('/api/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    })
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not update category')
      return false
    }
    await load()
    return true
  }

  async function del(row: Category) {
    if (row.in_use) return
    setError('')
    const res = await fetch(`/api/categories?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' })
    if (!res.ok) {
      setError((await res.json().catch(() => ({})))?.error ?? 'Could not delete category')
      return
    }
    load()
  }

  async function saveEdit() {
    if (!editingId) return
    const ok = await patch(editingId, { name: editName.trim() })
    if (ok) setEditingId(null)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Add category */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium text-gray-700">Add category</p>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Rent"
            className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-gray-900 outline-none focus:border-primary placeholder:text-gray-300"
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
              className={`rounded-2xl border border-gray-200 bg-white p-4 ${row.active ? '' : 'opacity-60'}`}
            >
              {editing ? (
                <div className="flex gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-gray-900 outline-none focus:border-primary"
                  />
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
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">{row.name}</p>
                    {row.in_use && (
                      <p className="text-xs text-gray-400">In use — deactivate instead of deleting</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(row.id)
                        setEditName(row.name)
                      }}
                      className="text-sm font-medium text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => del(row)}
                      disabled={row.in_use}
                      title={
                        row.in_use
                          ? 'Referenced by existing sends or budgets — deactivate instead'
                          : 'Delete category'
                      }
                      className="text-sm font-medium text-red-500 disabled:cursor-not-allowed disabled:text-gray-300"
                    >
                      Delete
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
        {rows.length === 0 && <p className="text-sm text-gray-400">No categories yet.</p>}
      </div>
    </div>
  )
}

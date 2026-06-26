'use client'

// OutOfPoolToggle — controlled toggle for the Send form. Off by default.
// When ON it reveals "Who funded this?" chips listing every active contributor
// and a blue info box explaining the send won't affect the pool balance. Exactly
// ONE primary funder is chosen (no more "Both" — a genuinely split send is logged
// as two separate out-of-pool sends). funded_by_id is required before save.

export type FunderOption = { id: string; name: string }

export default function OutOfPoolToggle({
  outOfPool,
  onToggle,
  contributors,
  fundedById,
  onFundedByChange,
}: {
  outOfPool: boolean
  onToggle: (next: boolean) => void
  contributors: FunderOption[]
  fundedById: string | null
  onFundedByChange: (id: string) => void
}) {
  return (
    <div className="rounded-2xl border border-gray-200 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium text-gray-900">Out of pool</p>
          <p className="text-xs text-gray-500">Paid from a personal account</p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={outOfPool}
          onClick={() => onToggle(!outOfPool)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            outOfPool ? 'bg-blue-500' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              outOfPool ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {outOfPool && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-700">
            This send won&apos;t affect the pool balance — it&apos;s tracked separately and
            attributed to whoever paid. If two people split it, log two separate sends.
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Who funded this?</p>
            {contributors.length === 0 ? (
              <p className="text-sm text-gray-400">No contributors available.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {contributors.map((c) => {
                  const selected = fundedById === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onFundedByChange(c.id)}
                      className={`rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                        selected
                          ? 'border-blue-500 bg-blue-500 text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                      }`}
                    >
                      {c.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

import { fmtUsd, toNum } from '@/lib/utils'

// BudgetBar — spend-vs-cap bar for a single category.
//   ≤ 85%  → teal  (on track)
//   85–100% → amber (near cap, needs attention)
//   > 100% → red   (over budget)
// The fill is clamped to 100% width even when over budget; the red colour and
// the ">100%" pct carry the overspend signal.

export default function BudgetBar({
  category,
  spent,
  cap,
  pct,
}: {
  category: string
  spent: string | number
  cap: string | number
  pct: string | number
}) {
  const spentNum = toNum(spent)
  const capNum = toNum(cap)
  // Prefer the server-computed pct; fall back to deriving it if absent.
  const pctNum = pct != null && pct !== '' ? toNum(pct) : capNum > 0 ? (spentNum / capNum) * 100 : 0

  const color =
    pctNum > 100 ? 'bg-red-500' : pctNum >= 85 ? 'bg-warn' : 'bg-primary'
  const pctText =
    pctNum > 100 ? 'text-red-500' : pctNum >= 85 ? 'text-warn' : 'text-gray-400'

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-gray-900">{category}</span>
        <span className="text-xs text-gray-500">
          {fmtUsd(spentNum)} / {fmtUsd(capNum)}
        </span>
      </div>

      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-[width] ${color}`}
          style={{ width: `${Math.min(pctNum, 100)}%` }}
        />
      </div>

      <p className={`mt-1 text-right text-xs font-medium ${pctText}`}>{Math.round(pctNum)}%</p>
    </div>
  )
}

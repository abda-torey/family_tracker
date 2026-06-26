// CategoryBars — horizontal bar chart with SEQUENTIAL TEAL shading (one hue,
// darker = larger), never a categorical rainbow. Amount label sits at the END of
// each bar, not inside. Bars are ≤24px thick with 4px rounded corners on a flat
// baseline. Rows are expected pre-sorted descending.
import { fmtUsd } from '@/lib/utils'

const TEAL = '29,158,117' // #1D9E75 as rgb, shaded via alpha

export default function CategoryBars({ rows }: { rows: { category: string; total: number }[] }) {
  if (rows.length === 0) return <p className="text-sm text-gray-400">No activity in this period.</p>

  const max = Math.max(1, ...rows.map((r) => r.total))

  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => {
        const ratio = r.total / max
        // Larger bars are darker: alpha scales from ~0.45 (smallest) to 1 (largest).
        const alpha = (0.45 + 0.55 * ratio).toFixed(2)
        return (
          <div key={r.category} className="flex items-center gap-3">
            <span className="w-24 shrink-0 truncate text-sm text-gray-600">{r.category}</span>
            <div className="flex flex-1 items-center gap-2">
              <div
                className="h-5 rounded-[4px]"
                style={{ width: `${Math.max(ratio * 100, 2)}%`, backgroundColor: `rgba(${TEAL},${alpha})` }}
              />
              <span className="shrink-0 text-sm font-medium tabular-nums text-gray-900">{fmtUsd(r.total)}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

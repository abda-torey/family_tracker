import { fmtUsd } from '@/lib/utils'

// PoolHero — the dark-teal balance card at the top of the Home dashboard.
// Three rows: the current (closing) balance, this month's activity, and the
// carry-forward from last month. Balance is fully derived — opening carries in
// from prior months, net = contributed − pool sends this month, closing =
// opening + net (and becomes next month's opening).

export default function PoolHero({
  openingBalance,
  contributed,
  sent,
  closingBalance,
  net,
}: {
  openingBalance: number
  contributed: number
  sent: number
  closingBalance: number
  net: number
}) {
  // Positive reads as healthy (white on the green card — a literal green would
  // be low-contrast here and isn't in the 3-colour system); amber flags an empty
  // pool, red a deficit.
  const closingTone =
    closingBalance > 0 ? 'text-white' : closingBalance === 0 ? 'text-warn' : 'text-red-400'
  const netTone = net < 0 ? 'text-red-300' : 'text-white'
  const netSign = net > 0 ? '+' : net < 0 ? '−' : ''

  return (
    <section className="rounded-3xl bg-[#0F6E56] px-6 py-7 text-white shadow-sm">
      {/* Top — current (closing) balance */}
      <p className="text-center text-sm font-medium text-white/70">Pool balance</p>
      <p className={`mt-1 text-center text-4xl font-bold tracking-tight ${closingTone}`}>
        {fmtUsd(closingBalance)}
      </p>

      {/* Middle — this month's activity */}
      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/10 px-2 py-3">
          <p className="text-xs font-medium text-white/60">Contributed</p>
          <p className="mt-0.5 text-base font-semibold">{fmtUsd(contributed)}</p>
        </div>
        <div className="rounded-2xl bg-white/10 px-2 py-3">
          <p className="text-xs font-medium text-white/60">Sent</p>
          <p className="mt-0.5 text-base font-semibold">{fmtUsd(sent)}</p>
        </div>
        <div className="rounded-2xl bg-white/10 px-2 py-3">
          <p className="text-xs font-medium text-white/60">Net</p>
          <p className={`mt-0.5 text-base font-semibold ${netTone}`}>
            {netSign}
            {fmtUsd(Math.abs(net))}
          </p>
        </div>
      </div>

      {/* Bottom — carry-forward (hidden on the first month, when opening is 0) */}
      {openingBalance !== 0 && (
        <div className="mt-4 rounded-2xl bg-white/10 px-4 py-2.5 text-center text-sm font-medium">
          {openingBalance > 0 ? (
            <span className="text-light">↑ {fmtUsd(openingBalance)} carried from last month</span>
          ) : (
            <span className="text-warn">↓ {fmtUsd(Math.abs(openingBalance))} deficit from last month</span>
          )}
        </div>
      )}
    </section>
  )
}

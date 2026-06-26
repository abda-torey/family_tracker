// MetricCard — muted 12px label above, bold 24px number below, optional small
// sub-label. No border — just a subtle background tint (per the reports design
// rules). `tone` colours the number (default neutral gray-900); keep accents
// rare so one accent dominates each view.
export default function MetricCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub?: string
  tone?: string
}) {
  return (
    <div className="rounded-2xl bg-gray-50 p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone ?? 'text-gray-900'}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  )
}

import { fmtUsd } from '@/lib/utils'

// TransactionRow — a single send in the Home "Recent sends" list.
// Out-of-pool sends are visually distinct: an inline blue badge plus the amount
// rendered in blue, since they don't draw down the shared pool.

export type SendRow = {
  id: string
  date: string
  category: string
  amount_usd: string | number
  out_of_pool: boolean
  funded_by: string | null
  recipient_name: string | null
}

// 'Jun 4' — avoids locale/timezone surprises by formatting the date parts.
function shortDate(iso: string) {
  const [, m, d] = iso.split('-').map(Number)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[(m ?? 1) - 1]} ${d}`
}

export default function TransactionRow({ send }: { send: SendRow }) {
  const oop = send.out_of_pool

  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-gray-900">
            {send.recipient_name ?? 'Unknown recipient'}
          </span>
          {oop && (
            <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
              Out of pool{send.funded_by ? ` · ${send.funded_by}` : ''}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-gray-500">
          {send.category} · {shortDate(send.date)}
        </p>
      </div>

      <span className={`shrink-0 font-semibold ${oop ? 'text-blue-600' : 'text-gray-900'}`}>
        −{fmtUsd(send.amount_usd)}
      </span>
    </div>
  )
}

// app/admin/page.tsx — admin landing. The email gate lives in the layout, so
// reaching this page already implies an admin session.
import Link from 'next/link'

const SECTIONS = [
  { href: '/admin/contributors', title: 'Contributors', desc: 'Pool members & senders, targets, active status' },
  { href: '/admin/categories', title: 'Categories', desc: 'Send/budget categories — add, rename, deactivate' },
  { href: '/admin/recipients', title: 'Recipients', desc: 'People money is sent to in Kenya' },
]

export default function AdminHome() {
  return (
    <div className="flex flex-col gap-3">
      {SECTIONS.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          className="rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
        >
          <p className="font-medium text-gray-900">{s.title}</p>
          <p className="mt-0.5 text-sm text-gray-500">{s.desc}</p>
        </Link>
      ))}
    </div>
  )
}

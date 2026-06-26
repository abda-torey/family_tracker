// Avatar — initials badge. Two deliberately distinct variants so senders and
// recipients are never confused: senders are TEAL CIRCLES, recipients are GRAY
// SQUARES. Shape + tint carry the distinction (keeping teal as the only accent
// colour; gray is neutral).
export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '?'
  )
}

export default function Avatar({
  name,
  variant = 'sender',
  size = 'sm',
}: {
  name: string
  variant?: 'sender' | 'recipient'
  size?: 'sm' | 'lg'
}) {
  const dims = size === 'lg' ? 'h-12 w-12 text-base' : 'h-9 w-9 text-xs'
  const look =
    variant === 'sender'
      ? 'rounded-full bg-light text-primary'
      : 'rounded-md bg-gray-100 text-gray-500'
  return (
    <span className={`flex shrink-0 items-center justify-center font-semibold ${dims} ${look}`}>
      {initials(name)}
    </span>
  )
}

'use client'

import { useState } from 'react'

// PinKeypad — 4-digit keypad with dot indicators. Self-contained:
//   • Fills teal dots as digits are entered.
//   • Auto-submits when the 4th digit lands (no submit button).
//   • Calls onSubmit(pin) and awaits a boolean. On false the dots flash red,
//     the row shakes, then clears after 1.2s so the user can try again.
//   • On true the parent navigates away — the keypad just stops accepting input.

type Status = 'idle' | 'checking' | 'error'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const

export default function PinKeypad({
  onSubmit,
}: {
  onSubmit: (pin: string) => Promise<boolean>
}) {
  const [pin, setPin] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function commit(value: string) {
    setStatus('checking')
    const ok = await onSubmit(value)
    if (ok) return // parent navigates; leave the dots filled
    // Wrong PIN — flash red, shake, then reset for another attempt
    setStatus('error')
    setTimeout(() => {
      setPin('')
      setStatus('idle')
    }, 1200)
  }

  function handleKey(key: string) {
    if (status !== 'idle') return // ignore taps while checking or flashing
    if (key === 'del') {
      setPin((p) => p.slice(0, -1))
      return
    }
    if (key === '' || pin.length >= 4) return

    const next = pin + key
    setPin(next)
    if (next.length === 4) commit(next)
  }

  const isError = status === 'error'

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      {/* Dot indicators */}
      <div className={`mb-10 flex gap-4 ${isError ? 'animate-shake' : ''}`}>
        {[0, 1, 2, 3].map((i) => {
          const filled = i < pin.length
          return (
            <span
              key={i}
              className={`h-4 w-4 rounded-full border-2 transition-colors ${
                isError && filled
                  ? 'border-red-500 bg-red-500'
                  : filled
                    ? 'border-primary bg-primary'
                    : 'border-gray-300 bg-transparent'
              }`}
            />
          )
        })}
      </div>

      <p className={`mb-6 h-5 text-sm ${isError ? 'text-red-500' : 'text-transparent'}`}>
        Wrong PIN. Try again.
      </p>

      {/* 3×4 keypad */}
      <div className="grid grid-cols-3 gap-4">
        {KEYS.map((key, i) => {
          if (key === '') return <span key={i} aria-hidden="true" />
          if (key === 'del') {
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleKey('del')}
                aria-label="Delete"
                className="flex h-18 w-18 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 active:bg-gray-200"
              >
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 5H8L2 12l6 7h13a1 1 0 001-1V6a1 1 0 00-1-1z" strokeLinejoin="round" />
                  <path d="M18 9l-5 6M13 9l5 6" strokeLinecap="round" />
                </svg>
              </button>
            )
          }
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleKey(key)}
              className="h-18 w-18 rounded-full bg-white text-2xl font-medium text-gray-900 shadow-sm ring-1 ring-gray-200 transition-colors hover:bg-light active:bg-light disabled:opacity-50"
              disabled={status !== 'idle'}
            >
              {key}
            </button>
          )
        })}
      </div>
    </div>
  )
}

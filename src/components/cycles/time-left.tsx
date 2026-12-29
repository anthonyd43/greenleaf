'use client'

import { useToday } from '@/components/ui/use-today'
import { daysLeftInMonth } from '@/lib/cycle-month'

/** Days left in the cycle's month from the viewer's date; a dash outside that month. */
export function TimeLeft({ month }: { month: string | null }) {
  const today = useToday()
  const left = today && month ? daysLeftInMonth(month, today) : null
  if (left == null) return '—'
  return (
    <>
      {left} <span className="c-2 text-xs font-medium tracking-normal">{left === 1 ? 'day' : 'days'}</span>
    </>
  )
}

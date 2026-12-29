'use client'

import { useToday } from '@/components/ui/use-today'
import { daysLeftInMonth } from '@/lib/cycle-month'

/** ' · 3 days left' in `month`, counted from the viewer's date. Nothing until that date is known. */
export function DaysLeft({ month }: { month: string }) {
  const today = useToday()
  const left = today ? daysLeftInMonth(month, today) : null
  if (left == null) return null
  return <>{' · '}{left} {left === 1 ? 'day' : 'days'} left</>
}

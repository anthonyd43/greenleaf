'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { useToday } from '@/components/ui/use-today'
import { cycleName, daysLeftInMonth, labelToMonth } from '@/lib/cycle-month'
import { CYCLE_STATUS } from '@/lib/status'

/** The open cycle in the sidebar: how far through its month the viewer's date is. */
export function CycleProgress({ cycleId, label }: { cycleId: number; label: string }) {
  const today = useToday()
  const month = labelToMonth(label)
  const left = today && month ? daysLeftInMonth(month, today) : null
  const day = left == null || !today ? null : Number(today.slice(8, 10))

  return (
    <Link href={`/cycles/${cycleId}`} className="well mb-2 flex flex-col gap-2.5 rounded-2xl p-3.5">
      <span className="between">
        <span className="t-cap font-medium">{cycleName(label)}</span>
        <Badge variant={CYCLE_STATUS.open.badge}>{CYCLE_STATUS.open.label}</Badge>
      </span>
      {day != null && left != null && (
        <>
          <span className="bar" aria-hidden="true">
            <i style={{ width: `${(day / (day + left)) * 100}%` }} />
          </span>
          <span className="t-cap c-3 num">
            Day {day} of {day + left} · {left} {left === 1 ? 'day' : 'days'} left
          </span>
        </>
      )}
    </Link>
  )
}

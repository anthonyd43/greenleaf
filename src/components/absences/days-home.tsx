import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { listMonthDays, type AbsRange } from '@/lib/absence-month'
import { formatMonth } from '@/lib/dates'
import { monthToRange } from '@/lib/usage-period'

export function DaysHome({
  month,
  isCycleMonth,
  housemates,
  absences,
  viewerId,
}: {
  month: string
  /** The shown month is the open cycle's month. */
  isCycleMonth: boolean
  housemates: { id: number; name: string }[]
  absences: (AbsRange & { housemateId: number })[]
  viewerId: number | null
}) {
  const total = Number(monthToRange(month).end.slice(8))
  return (
    <Card role="group" aria-label="Days home">
      <div className="card-h">
        <div>
          <h2 className="t-card">{isCycleMonth ? 'Days home this cycle' : 'Days home'}</h2>
          <p className="t-cap c-2 mt-0.5">
            {formatMonth(month)} · {total} days
          </p>
        </div>
      </div>
      <div className="stack gap-3.5">
        {housemates.map(h => {
          const home = total - listMonthDays(absences.filter(a => a.housemateId === h.id), month).length
          return (
            <div key={h.id} className="hstack">
              <Avatar name={h.name} me={h.id === viewerId} />
              <div className="min-w-0 flex-1">
                <div className="between mb-1.5">
                  <span className="t-strong truncate">{h.name.split(' ')[0]}</span>
                  <span className="num t-sm c-2 whitespace-nowrap">
                    {home} of {total}
                  </span>
                </div>
                <div className="bar">
                  <i style={{ width: `${(home / total) * 100}%` }} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

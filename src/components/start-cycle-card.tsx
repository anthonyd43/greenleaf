import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { MonthYearInput } from '@/components/ui/month-year-input'
import { SubmitButton } from '@/components/ui/submit-button'
import { createCycle } from '@/lib/actions/bills'
import { cycleShortName, defaultNewCycleMonth } from '@/lib/cycle-month'
import { formatMonth } from '@/lib/dates'
import { listCycles } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'

export async function StartCycleCard() {
  const [latest] = await listCycles()
  const month = defaultNewCycleMonth(latest?.label, new Date().toISOString().slice(0, 10))

  return (
    <Card variant="accent" className="flex flex-col gap-4 p-6 max-desk:p-5">
      <div className="between">
        <span className="t-over">Between cycles</span>
        {latest && (
          <Badge variant={CYCLE_STATUS[latest.status].badge}>
            {cycleShortName(latest.label)} {CYCLE_STATUS[latest.status].label.toLowerCase()}
          </Badge>
        )}
      </div>
      <div>
        <h2 className="t-title">Start {formatMonth(month)}</h2>
        <p className="t-sm c-2 mt-1.5">A cycle is one calendar month. Start it when the first bill arrives.</p>
      </div>
      <form action={createCycle} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[260px] flex-1">
          <MonthYearInput name="month" label="Cycle" defaultMonth={month} required />
        </div>
        <SubmitButton className="btn primary max-desk:w-full" pendingLabel="Starting…">
          Start cycle
          <ArrowRight className="ic s16" />
        </SubmitButton>
      </form>
    </Card>
  )
}

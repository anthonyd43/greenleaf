import { AbsenceCalendar } from '@/components/absence-calendar'
import { TripList, type Trip } from '@/components/absences/trip-list'
import { PageHeader } from '@/components/ui/page-header'
import { labelToMonth } from '@/lib/cycle-month'
import { formatMonth, formatRange } from '@/lib/dates'
import { getOpenCycle, listAbsences, listCycles, listHousemates } from '@/lib/queries'
import { inclusiveDays } from '@/lib/split/engine'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

/** Trip dates, naming the year only when it is not this one. */
function tripDates(start: string, end: string): string {
  const range = formatRange(start, end)
  const year = start.slice(0, 4)
  const thisYear = String(new Date().getUTCFullYear())
  return year === end.slice(0, 4) && year !== thisYear ? `${range}, ${year}` : range
}

export default async function AbsencesPage() {
  const [rows, mates, cycles, openCycle, viewer] = await Promise.all([
    listAbsences(),
    listHousemates(),
    listCycles(),
    getOpenCycle(),
    getViewer(),
  ])

  const lockedMonths = cycles
    .filter(c => c.status !== 'open')
    .map(c => labelToMonth(c.label))
    .filter(month => month != null)
    .sort()

  const trips: Trip[] = rows.map(({ absence, housemate }) => ({
    id: absence.id,
    housemateId: housemate.id,
    name: housemate.name.split(' ')[0],
    days: inclusiveDays(absence.startDate, absence.endDate),
    dates: tripDates(absence.startDate, absence.endDate),
    note: absence.note,
    lockedMonths: [...new Set(lockedMonths)]
      .filter(month => month >= absence.startDate.slice(0, 7) && month <= absence.endDate.slice(0, 7))
      .map(month => formatMonth(month).split(' ')[0]),
  }))

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 max-rail:gap-4">
      <PageHeader title="Absences" sub="Days away lower your share of electricity, gas and water" />
      <AbsenceCalendar
        housemates={mates.map(m => ({ id: m.id, name: m.name }))}
        absences={rows.map(({ absence }) => absence)}
        viewerId={viewer?.housemate?.id ?? null}
        cycleMonth={openCycle ? labelToMonth(openCycle.label) : null}
      >
        <TripList trips={trips} />
      </AbsenceCalendar>
    </div>
  )
}

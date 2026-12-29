import { AbsenceCalendar } from '@/components/absence-calendar'
import { TripList, type Trip } from '@/components/absences/trip-list'
import { PageHeader } from '@/components/ui/page-header'
import { labelToMonth } from '@/lib/cycle-month'
import { formatMonth, formatRange } from '@/lib/dates'
import { getOpenCycle, listAbsences, listCycleCollections, listCycles, listHousemates } from '@/lib/queries'
import { inclusiveDays } from '@/lib/split/engine'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

function tripDates(start: string, end: string): string {
  const range = formatRange(start, end)
  const year = start.slice(0, 4)
  const thisYear = String(new Date().getUTCFullYear())
  return year === end.slice(0, 4) && year !== thisYear ? `${range}, ${year}` : range
}

export default async function AbsencesPage() {
  const [rows, mates, cycles, collections, openCycle, viewer] = await Promise.all([
    listAbsences(),
    listHousemates(),
    listCycles(),
    listCycleCollections(),
    getOpenCycle(),
    getViewer(),
  ])

  // Finalizing creates the payment rows. An imported cycle has none, so a trip still changes its estimate.
  const lockedMonths = cycles
    .filter(c => collections.has(c.id))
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
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 max-desk:gap-4">
      <PageHeader title="Absences" sub="Days away lower your share of electricity, gas and water" />
      <AbsenceCalendar
        housemates={mates.map(m => ({ id: m.id, name: m.name }))}
        absences={rows.map(({ absence }) => absence)}
        viewerId={viewer?.housemate?.id ?? null}
        cycleMonth={openCycle ? labelToMonth(openCycle.label) : null}
        serverToday={new Date().toISOString().slice(0, 10)}
      >
        <TripList trips={trips} />
      </AbsenceCalendar>
    </div>
  )
}

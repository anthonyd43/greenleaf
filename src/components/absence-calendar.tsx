'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { DaysHome } from '@/components/absences/days-home'
import { SubmitButton } from '@/components/ui/submit-button'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { useToday } from '@/components/ui/use-today'
import { listMonthDays, type AbsRange } from '@/lib/absence-month'
import { createAbsence, saveAbsenceMonth } from '@/lib/actions/absences'
import { addMonths } from '@/lib/cycle-month'
import { formatMonth } from '@/lib/dates'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

type Housemate = { id: number; name: string }
type Absence = AbsRange & { housemateId: number }

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function buildGrid(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number)
  const leadBlanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate()

  const cells: (string | null)[] = Array(leadBlanks).fill(null)
  for (let day = 1; day <= totalDays; day++) cells.push(`${month}-${pad2(day)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function spokenDay(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function dayClass(away: boolean, pending: boolean, today: boolean): string {
  return ['day', away && 'away', pending && 'pending', today && 'today'].filter(Boolean).join(' ')
}

function MonthGrid({
  housemateId,
  firstName,
  month,
  today,
  ranges,
  onDirtyChange,
  children,
}: {
  housemateId: number
  firstName: string
  month: string
  today: string | null
  ranges: AbsRange[]
  onDirtyChange: (dirty: boolean) => void
  children: React.ReactNode
}) {
  const initialDays = useMemo(() => listMonthDays(ranges, month), [ranges, month])
  const [selected, setSelected] = useState<Set<string>>(() => new Set(initialDays))
  const [note, setNote] = useState('')

  const saved = useMemo(() => new Set(initialDays), [initialDays])
  const added = [...selected].filter(d => !saved.has(d)).length
  const removed = initialDays.filter(d => !selected.has(d)).length
  const changes = added + removed
  const dirty = changes > 0

  useEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])

  function toggleDay(iso: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (!next.delete(iso)) next.add(iso)
      return next
    })
  }

  function reset() {
    setSelected(new Set(initialDays))
    setNote('')
  }

  const monthName = formatMonth(month).split(' ')[0]

  return (
    <>
      <div
        className="grid grid-cols-7 gap-2.5 max-desk:gap-1.5"
        role="group"
        aria-label={`${firstName}'s days away, ${formatMonth(month)}`}
      >
        {WEEKDAYS.map(w => (
          <span key={w} className="t-cap c-3 text-center">
            {w}
          </span>
        ))}
        {buildGrid(month).map((iso, i) => {
          if (!iso) return <span key={i} />
          const away = selected.has(iso)
          const pending = away !== saved.has(iso)
          const isToday = iso === today
          return (
            <button
              key={iso}
              type="button"
              onClick={() => toggleDay(iso)}
              aria-pressed={away}
              aria-label={[spokenDay(iso), isToday && 'today', away && 'away', pending && 'not saved yet']
                .filter(Boolean)
                .join(', ')}
              className={dayClass(away, pending, isToday)}
            >
              {Number(iso.slice(-2))}
              {(away || isToday) && <small>{away ? 'away' : 'today'}</small>}
            </button>
          )
        })}
      </div>

      {children}

      <form action={saveAbsenceMonth} className="-mx-5 -mb-5 mt-4 flex flex-col gap-3 border-t border-line px-5 py-3 max-desk:-mx-4 max-desk:-mb-4 max-desk:px-4">
        <input type="hidden" name="housemateId" value={housemateId} />
        <input type="hidden" name="month" value={month} />
        <input type="hidden" name="days" value={JSON.stringify([...selected].sort())} />

        {added > 0 && (
          <label className="field">
            <span className="label">Note for the newly added days</span>
            <input
              name="note"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. vacation"
              className="input"
            />
          </label>
        )}

        <div className="flex items-center justify-between gap-4 max-desk:flex-col max-desk:items-stretch">
          <p className="c-2">
            {firstName} · {selected.size} {selected.size === 1 ? 'day' : 'days'} away in {monthName}
            {dirty && ` · ${changes} unsaved ${changes === 1 ? 'change' : 'changes'}`}
          </p>
          <div className="hstack gap-2">
            <button type="button" onClick={reset} disabled={!dirty} className="btn max-desk:flex-1">
              Reset
            </button>
            <SubmitButton className="btn primary max-desk:flex-1" pendingLabel="Saving…" disabled={!dirty}>
              Save
            </SubmitButton>
          </div>
        </div>
      </form>
    </>
  )
}

function RangeForm({
  housemateId,
  firstName,
  blocked,
  open,
  onToggle,
}: {
  housemateId: number
  firstName: string
  blocked: boolean
  open: boolean
  onToggle: () => void
}) {
  const [start, setStart] = useState('')
  const panelId = useId()

  return (
    <div className="mt-4">
      <div className="t-cap c-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5">
          <span className="dot me opacity-50" aria-hidden="true" />
          Away
        </span>
        <span className="flex items-center gap-1.5">
          <span className="dot border border-tx2 bg-transparent" aria-hidden="true" />
          Today
        </span>
        <span className="c-3">Tap days to mark them away</span>
        <button
          type="button"
          className="btn ghost sm ml-auto"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <CalendarDays className="ic s14" />
          Add a date range instead
        </button>
      </div>
      {open && (
        <form
          id={panelId}
          action={createAbsence}
          onReset={() => setStart('')}
          className="well mt-3 grid grid-cols-[1fr_1fr_1.4fr] gap-3 p-4 max-desk:grid-cols-2 max-desk:p-3.5"
        >
          <input type="hidden" name="housemateId" value={housemateId} />
          <label className="field">
            <span className="label">Start date</span>
            <input name="startDate" type="date" className="input num w-full" onChange={e => setStart(e.target.value)} required />
          </label>
          <label className="field">
            <span className="label">End date</span>
            <input name="endDate" type="date" className="input num w-full" min={start} required />
          </label>
          <label className="field max-desk:col-span-2">
            <span className="label">Note</span>
            <input name="note" placeholder="e.g. work trip" className="input w-full" />
          </label>
          <div className="col-span-full flex items-center justify-between gap-3">
            <p className="help">{blocked ? 'Save or reset the tapped days first.' : `Adds one trip for ${firstName}.`}</p>
            <SubmitButton className="btn sm" pendingLabel="Adding…" disabled={blocked}>
              Add trip
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  )
}

export function AbsenceCalendar({
  housemates,
  absences,
  viewerId,
  cycleMonth,
  serverToday,
  children,
}: {
  housemates: Housemate[]
  absences: Absence[]
  viewerId: number | null
  cycleMonth: string | null
  /** Picks the month to show until the browser's own date is known. */
  serverToday: string
  children: React.ReactNode
}) {
  const [housemateId, setHousemateId] = useState(viewerId ?? housemates[0]?.id ?? null)
  const today = useToday()
  const [pickedMonth, setPickedMonth] = useState<string | null>(null)
  const month = pickedMonth ?? (today ?? serverToday).slice(0, 7)
  const [dirty, setDirty] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)

  const ranges = useMemo(() => absences.filter(a => a.housemateId === housemateId), [absences, housemateId])
  const selected = housemates.find(h => h.id === housemateId)
  const firstName = selected?.name.split(' ')[0] ?? ''
  const gridKey = [housemateId, month, ...ranges.map(r => `${r.id}:${r.startDate}:${r.endDate}`)].join('|')

  return (
    <div className="cols">
      <div className="col">
        <Card role="group" aria-label="Calendar">
          <h2 className="sr-only">Calendar</h2>
          {housemateId == null ? (
            <p className="c-2">Add a housemate first.</p>
          ) : (
            <>
              <div className="between mb-4 flex-wrap">
                <div className="seg" role="group" aria-label="Housemate">
                  {housemates.map(h => {
                    const on = h.id === housemateId
                    return (
                      <button
                        key={h.id}
                        type="button"
                        aria-pressed={on}
                        disabled={dirty}
                        onClick={() => setHousemateId(h.id)}
                        className={on ? 'on !pl-1' : '!pl-1 disabled:opacity-50'}
                      >
                        <Avatar name={h.name} me={h.id === viewerId} size={20} />
                        {h.name.split(' ')[0]}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center gap-1 max-desk:w-full max-desk:justify-between">
                  <button
                    type="button"
                    className="icon-btn disabled:opacity-40 max-desk:size-10"
                    disabled={dirty}
                    onClick={() => setPickedMonth(addMonths(month, -1))}
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="ic" />
                  </button>
                  <span className="min-w-[120px] text-center font-medium whitespace-nowrap" aria-live="polite">
                    {formatMonth(month)}
                  </span>
                  <button
                    type="button"
                    className="icon-btn disabled:opacity-40 max-desk:size-10"
                    disabled={dirty}
                    onClick={() => setPickedMonth(addMonths(month, 1))}
                    aria-label="Next month"
                  >
                    <ChevronRight className="ic" />
                  </button>
                  <button type="button" className="btn sm ml-1" disabled={dirty} onClick={() => setPickedMonth(null)}>
                    Today
                  </button>
                </div>
              </div>

              {dirty && (
                <p className="help mb-3">Save or reset first. Housemate and month stay locked until then.</p>
              )}

              <MonthGrid
                key={gridKey}
                housemateId={housemateId}
                firstName={firstName}
                month={month}
                today={today}
                ranges={ranges}
                onDirtyChange={setDirty}
              >
                <RangeForm
                  housemateId={housemateId}
                  firstName={firstName}
                  blocked={dirty}
                  open={rangeOpen}
                  onToggle={() => setRangeOpen(o => !o)}
                />
              </MonthGrid>
            </>
          )}
        </Card>
      </div>

      <div className="side">
        <DaysHome
          month={month}
          isCycleMonth={month === cycleMonth}
          housemates={housemates}
          absences={absences}
          viewerId={viewerId}
        />
        {children}
      </div>
    </div>
  )
}

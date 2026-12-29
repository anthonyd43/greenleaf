'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { DaysHome } from '@/components/absences/days-home'
import { SubmitButton } from '@/components/absences/submit-button'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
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

/** Mon-first grid of ISO days for `month`, with `null` for the blanks around it. */
function buildGrid(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number)
  const leadBlanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate()

  const cells: (string | null)[] = Array(leadBlanks).fill(null)
  for (let day = 1; day <= totalDays; day++) cells.push(`${month}-${pad2(day)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

/** Today from the viewer's local clock: a UI default, not date maths on stored data. */
function localToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

/** 'Saturday, December 12' */
function spokenDay(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function dayClass(away: boolean, pending: boolean, today: boolean): string {
  const fill = pending
    ? `border-transparent bg-glass-accent font-semibold shadow-[inset_0_0_0_2px_var(--accent)]`
    : away
      ? 'border-transparent bg-(--accent) font-semibold text-ink-on-accent'
      : `bg-glass-surface hover:bg-glass-raised ${today ? 'border-(--border-highlight)' : 'border-border-subtle'}`
  return `flex h-14 flex-col items-center justify-center rounded-(--radius-md) border text-[15px] font-medium tabular-nums max-rail:h-[46px] ${fill}`
}

function MonthGrid({
  housemateId,
  firstName,
  month,
  ranges,
  onDirtyChange,
  children,
}: {
  housemateId: number
  firstName: string
  month: string
  ranges: AbsRange[]
  onDirtyChange: (dirty: boolean) => void
  /** Rendered between the days and the save footer. */
  children: React.ReactNode
}) {
  const today = localToday()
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
        className="grid grid-cols-7 gap-1.5 max-rail:gap-1"
        role="group"
        aria-label={`${firstName}'s days away, ${formatMonth(month)}`}
      >
        {WEEKDAYS.map(w => (
          <span key={w} className="t-over pb-1 text-center normal-case">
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
              {isToday && <span className="text-[11px] leading-3 font-medium opacity-80">today</span>}
            </button>
          )
        })}
      </div>

      {children}

      <form action={saveAbsenceMonth} className="mt-5 flex flex-col gap-4 border-t border-border-subtle pt-4">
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

        <div className="flex items-center justify-between gap-4 max-rail:flex-col max-rail:items-stretch">
          <p className="t-sm c-2 max-rail:text-xs">
            {firstName} · {selected.size} {selected.size === 1 ? 'day' : 'days'} away in {monthName}
            {dirty && ` · ${changes} unsaved ${changes === 1 ? 'change' : 'changes'}`}
          </p>
          <div className="hstack">
            {dirty && (
              <button type="button" onClick={reset} className="btn glassy max-rail:flex-1">
                Reset
              </button>
            )}
            <SubmitButton className="btn primary max-rail:flex-1" pendingLabel="Saving…" disabled={!dirty}>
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
  /** Held by the caller, so that it survives the remount that follows a save. */
  open: boolean
  onToggle: () => void
}) {
  const [start, setStart] = useState('')
  const panelId = useId()

  return (
    <div className="mt-3">
      <button
        type="button"
        className="btn ghost -ml-2 max-rail:min-h-10"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <CalendarDays className="ic s16" />
        Add a date range instead
      </button>
      {open && (
        <form
          id={panelId}
          action={createAbsence}
          onReset={() => setStart('')}
          className="well mt-1 grid grid-cols-[1fr_1fr_1.4fr] gap-3 p-4 max-rail:grid-cols-2 max-rail:p-3.5"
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
          <label className="field max-rail:col-span-2">
            <span className="label">Note</span>
            <input name="note" placeholder="e.g. work trip" className="input w-full" />
          </label>
          <div className="col-span-full flex items-center justify-between gap-3">
            <p className="help">{blocked ? 'Save or reset the tapped days first.' : `Adds one trip for ${firstName}.`}</p>
            <SubmitButton className="btn glassy sm max-rail:min-h-10" pendingLabel="Adding…" disabled={blocked}>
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
  children,
}: {
  housemates: Housemate[]
  absences: Absence[]
  /** The signed-in housemate, selected to begin with. */
  viewerId: number | null
  /** The open cycle's month, 'YYYY-MM'. */
  cycleMonth: string | null
  /** Sits under the days-home summary in the side column. */
  children: React.ReactNode
}) {
  const [housemateId, setHousemateId] = useState(viewerId ?? housemates[0]?.id ?? null)
  const [month, setMonth] = useState(() => localToday().slice(0, 7))
  const [dirty, setDirty] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)

  const ranges = useMemo(() => absences.filter(a => a.housemateId === housemateId), [absences, housemateId])
  const selected = housemates.find(h => h.id === housemateId)
  const firstName = selected?.name.split(' ')[0] ?? ''
  // Remounting drops the tapped days, which is right once the saved data or the view changes.
  const gridKey = [housemateId, month, ...ranges.map(r => `${r.id}:${r.startDate}:${r.endDate}`)].join('|')

  return (
    <div className="cols">
      <div className="col">
        <Card role="group" aria-label="Calendar">
          <div className="card-h">
            <h2 className="t-card">Calendar</h2>
          </div>
          {housemateId == null ? (
            <p className="t-sm c-2">Add a housemate first.</p>
          ) : (
            <>
              <div className="between mb-5 max-rail:flex-col max-rail:items-stretch">
                <div className="chips max-rail:gap-1.5" role="group" aria-label="Housemate">
                  {housemates.map(h => {
                    const on = h.id === housemateId
                    return (
                      <button
                        key={h.id}
                        type="button"
                        aria-pressed={on}
                        disabled={dirty}
                        onClick={() => setHousemateId(h.id)}
                        className={`chip py-[5px] pr-3.5 pl-[5px] disabled:opacity-50 max-rail:min-h-10 max-rail:pr-2.5 ${on ? 'on disabled:opacity-100' : ''}`}
                      >
                        <Avatar
                          name={h.name}
                          me={h.id === viewerId}
                          size={24}
                          className={on ? 'border-transparent bg-ink-on-accent text-(--accent)' : undefined}
                        />
                        {h.name.split(' ')[0]}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center gap-1 max-rail:justify-between">
                  <button
                    type="button"
                    className="icon-btn disabled:opacity-40 max-rail:size-10"
                    disabled={dirty}
                    onClick={() => setMonth(m => addMonths(m, -1))}
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="ic" />
                  </button>
                  <span className="t-strong min-w-[116px] text-center whitespace-nowrap" aria-live="polite">
                    {formatMonth(month)}
                  </span>
                  <button
                    type="button"
                    className="icon-btn disabled:opacity-40 max-rail:size-10"
                    disabled={dirty}
                    onClick={() => setMonth(m => addMonths(m, 1))}
                    aria-label="Next month"
                  >
                    <ChevronRight className="ic" />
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

      <div className="side rail:w-[360px]">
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

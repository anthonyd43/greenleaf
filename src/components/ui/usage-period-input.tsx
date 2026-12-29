'use client'

import { useState } from 'react'
import { MonthYearInput } from '@/components/ui/month-year-input'
import { useFormResets } from '@/components/ui/use-form-resets'

const MODES = [
  { mode: 'month', label: 'Month' },
  { mode: 'dates', label: 'Specific dates' },
] as const

type Mode = (typeof MODES)[number]['mode']

type UsagePeriodProps = {
  /** 'YYYY-MM' the month picker starts on. */
  defaultMonth?: string
  /** 'YYYY-MM-DD' values the date fields start on if the user switches to specific dates. */
  defaultStart?: string
  defaultEnd?: string
}

export function UsagePeriodInput(props: UsagePeriodProps) {
  const [ref, resets] = useFormResets()
  return (
    <div ref={ref} className="field col-span-2 gap-2.5">
      <UsagePeriodFields key={resets} {...props} />
    </div>
  )
}

function UsagePeriodFields({ defaultMonth, defaultStart, defaultEnd }: UsagePeriodProps) {
  // Dates mode is preselected only when dates are given without a month; otherwise month mode wins.
  const initialMode: Mode = !defaultMonth && (defaultStart || defaultEnd) ? 'dates' : 'month'
  const [mode, setMode] = useState<Mode>(initialMode)

  return (
    <>
      <div className="usage-h">
        <span>Usage period</span>
        <div className="seg" role="group" aria-label="Usage period">
          {MODES.map(m => (
            <button
              key={m.mode}
              type="button"
              onClick={() => setMode(m.mode)}
              aria-pressed={mode === m.mode}
              className={mode === m.mode ? 'on' : undefined}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'month' ? (
        <MonthYearInput name="usageMonth" label="Usage" defaultMonth={defaultMonth} />
      ) : (
        <div className="grid-2">
          <label className="field">
            <span className="label">Start date</span>
            <input name="usageStart" type="date" defaultValue={defaultStart} className="input" />
          </label>
          <label className="field">
            <span className="label">End date</span>
            <input name="usageEnd" type="date" defaultValue={defaultEnd} className="input" />
          </label>
        </div>
      )}
    </>
  )
}

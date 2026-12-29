'use client'

import { useEffect, useRef, useState } from 'react'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Month + year picker that submits `name` as 'YYYY-MM' (or '' while incomplete).
 * Built from a select and a number field instead of <input type="month">, which
 * Firefox and desktop Safari render as a plain text box.
 */
export function MonthYearInput({
  name,
  label,
  defaultMonth,
  required = false,
}: {
  name: string
  /** What is being picked, for screen readers, e.g. "Usage" → "Usage month" / "Usage year". */
  label: string
  /** 'YYYY-MM' */
  defaultMonth?: string
  required?: boolean
}) {
  const [month, setMonth] = useState(defaultMonth?.slice(5, 7) ?? '')
  const [year, setYear] = useState(defaultMonth?.slice(0, 4) ?? '')
  const value = month && /^\d{4}$/.test(year) ? `${year}-${month}` : ''
  // A form reset (React runs one after a form action) blanks the select in the DOM while the
  // state keeps the month, so remount the fields once the reset has run.
  const [resets, setResets] = useState(0)
  const hidden = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const form = hidden.current?.form
    if (!form) return
    const onReset = () => setTimeout(() => setResets(n => n + 1))
    form.addEventListener('reset', onReset)
    return () => form.removeEventListener('reset', onReset)
  }, [])

  return (
    <div className="month-year" key={resets}>
      <input ref={hidden} type="hidden" name={name} value={value} />
      <label className="field">
        <span className="label">Month</span>
        <select
          aria-label={`${label} month`}
          value={month}
          onChange={e => setMonth(e.target.value)}
          // Half a month is not a month: once either part is filled in, both are needed.
          required={required || year !== ''}
          className="input"
        >
          {(!required || month === '') && <option value="">Month</option>}
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, '0')}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="label">Year</span>
        <input
          type="number"
          aria-label={`${label} year`}
          value={year}
          onChange={e => setYear(e.target.value)}
          min={2000}
          max={2100}
          step={1}
          placeholder="Year"
          required={required || month !== ''}
          className="input num"
        />
      </label>
    </div>
  )
}

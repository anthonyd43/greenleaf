'use client'

import { useState } from 'react'
import { useFormResets } from '@/components/ui/use-form-resets'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

type MonthYearProps = {
  name: string
  /** What is being picked, for screen readers, e.g. "Usage" → "Usage month" / "Usage year". */
  label: string
  /** 'YYYY-MM' */
  defaultMonth?: string
  required?: boolean
}

/**
 * Month + year picker that submits `name` as 'YYYY-MM' (or '' while incomplete).
 * Built from a select and a number field instead of <input type="month">, which
 * Firefox and desktop Safari render as a plain text box.
 */
export function MonthYearInput(props: MonthYearProps) {
  const [ref, resets] = useFormResets()
  return (
    <div ref={ref} className="month-year">
      <MonthYearFields key={resets} {...props} />
    </div>
  )
}

function MonthYearFields({ name, label, defaultMonth, required = false }: MonthYearProps) {
  const [month, setMonth] = useState(defaultMonth?.slice(5, 7) ?? '')
  const [year, setYear] = useState(defaultMonth?.slice(0, 4) ?? '')
  const value = month && /^\d{4}$/.test(year) ? `${year}-${month}` : ''

  return (
    <>
      <input type="hidden" name={name} value={value} />
      <label className="field">
        <span className="label">Month</span>
        <select
          aria-label={`${label} month`}
          value={month}
          onChange={e => setMonth(e.target.value)}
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
    </>
  )
}

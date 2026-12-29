'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { IconSquare } from '@/components/ui/icon-square'
import { cycleName, cycleShortName, cycleTick } from '@/lib/cycle-month'
import { formatCents } from '@/lib/money'
import type { UtilityTrendData } from '@/lib/trends'

const SHORT_RANGE = 7

const whole = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`

function change(cents: number) {
  if (cents === 0) return 'same'
  return `${cents > 0 ? '+' : '−'}${formatCents(Math.abs(cents))}`
}

/** One bar per cycle for the household total, then the newest cycle utility by utility. */
export function UtilityTrends({ data, personal }: { data: UtilityTrendData; personal: string[] }) {
  const [all, setAll] = useState(false)
  if (data.cycles.length === 0) return null

  const shown = all ? data.cycles.length : Math.min(SHORT_RANGE, data.cycles.length)
  const cycles = data.cycles.slice(-shown)
  const totals = data.series.All.slice(-shown)
  const latest = cycles[cycles.length - 1]
  const previous = data.cycles.length > 1 ? data.cycles[data.cycles.length - 2] : null
  const hi = Math.max(...totals)
  const lo = Math.min(...totals)
  const average = Math.round(totals.reduce((a, v) => a + v, 0) / totals.length)

  const utilities = Object.entries(data.series)
    .filter(([name]) => name !== 'All' && !personal.includes(name))
    .map(([name, values]) => ({
      name,
      cents: values[values.length - 1],
      delta: previous ? values[values.length - 1] - values[values.length - 2] : null,
    }))
    .filter(u => u.cents > 0)
    .sort((a, b) => b.cents - a.cents)
  const biggest = utilities[0]?.cents ?? 1

  return (
    <Card role="region" aria-label="Household spending" className="@container flex flex-col gap-4">
      <div className="between">
        <h2 className="t-card">Household spending</h2>
        {data.cycles.length > SHORT_RANGE && (
          <div className="seg" role="group" aria-label="Cycles shown">
            {[false, true].map(value => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={all === value}
                onClick={() => setAll(value)}
                className={all === value ? 'on' : undefined}
              >
                {value ? data.cycles.length : SHORT_RANGE} cycles
              </button>
            ))}
          </div>
        )}
      </div>

      {data.cycles.length < 2 ? (
        <p className="c-2">Not enough cycles yet. Trends appear after two cycles.</p>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-6 gap-y-2">
            <div>
              <dt className="t-cap c-3">{cycleShortName(latest.label)}</dt>
              <dd className="money lg">{formatCents(totals[totals.length - 1])}</dd>
            </div>
            <div>
              <dt className="t-cap c-3">Average</dt>
              <dd className="money lg">{formatCents(average)}</dd>
            </div>
            <div>
              <dt className="t-cap c-3">Range</dt>
              <dd className="money lg c-2 font-medium">{whole(lo)} – {whole(hi)}</dd>
            </div>
          </dl>
          <ol className="chart" aria-label="Household total by cycle">
            {cycles.map((c, i) => {
              const last = i === cycles.length - 1
              const labelled = last || totals[i] === hi || totals[i] === lo
              return (
                <li key={c.cycleId} className={last ? 'on' : undefined} title={`${cycleName(c.label)}: ${formatCents(totals[i])}`}>
                  <span className="sr-only">{cycleName(c.label)}: {formatCents(totals[i])}</span>
                  <span className="num" aria-hidden="true">{labelled ? whole(totals[i]) : '\u00a0'}</span>
                  <span className="chart-t" aria-hidden="true">
                    <i style={{ height: `${hi > 0 ? (totals[i] / hi) * 100 : 0}%` }} />
                  </span>
                  <span aria-hidden="true">{cycleTick(c.label)}</span>
                </li>
              )
            })}
          </ol>
        </>
      )}

      <div className="hr" />
      <div className="flex flex-col gap-2">
        <div className="t-cap c-3 flex gap-3">
          <h3 className="flex-1">{cycleShortName(latest.label)} by utility</h3>
          {previous && <span className="hidden w-16 text-right @[380px]:block">vs {cycleTick(previous.label)}</span>}
          <span className="w-16 text-right">Amount</span>
        </div>
        {utilities.length === 0 && <p className="c-2">No confirmed bills in this cycle.</p>}
        <ul className="flex flex-col gap-2">
          {utilities.map(u => (
            <li key={u.name} className="flex items-center gap-3">
              <IconSquare name={u.name} small />
              <span className="w-20 truncate font-medium">{u.name}</span>
              <span className="bar flex-1" aria-hidden="true">
                <i style={{ width: `${(u.cents / biggest) * 100}%` }} />
              </span>
              {u.delta != null && (
                <span className="t-cap c-3 num hidden w-16 text-right @[380px]:block">{change(u.delta)}</span>
              )}
              <span className="money w-16 text-right">{formatCents(u.cents)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

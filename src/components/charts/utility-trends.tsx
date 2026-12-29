'use client'

import { useId, useState } from 'react'
import { Card } from '@/components/ui/card'
import { cycleTick } from '@/lib/cycle-month'
import { formatCents } from '@/lib/money'
import type { UtilityTrendData } from '@/lib/trends'

// Close to the card's drawn width, so strokes and points keep their size.
const W = 560, H = 200
const X0 = 10, X1 = 550, Y0 = 22, Y1 = 182

/** One line per selection: the household total, or a single utility, across recent cycles. */
export function UtilityTrends({ data, className }: { data: UtilityTrendData; className?: string }) {
  const fillId = useId()
  const utilities = Object.keys(data.series).filter(k => k !== 'All')
  const chips = ['All', ...utilities]
  const maxRange = Math.min(12, data.cycles.length)
  const [util, setUtil] = useState('All')
  const [range, setRange] = useState(maxRange)
  const [hover, setHover] = useState<number | null>(null)

  if (data.cycles.length < 2) {
    return (
      <Card role="region" aria-label="Utility trends" className={className}>
        <h2 className="t-card">Utility trends</h2>
        <p className="c-2 mt-2">Not enough cycles yet. Trends appear after two cycles.</p>
      </Card>
    )
  }

  const shown = Math.max(2, Math.min(range, maxRange))
  const full = data.series[util] ?? data.series.All
  const series = full.slice(data.cycles.length - shown)
  const labels = data.cycles.slice(data.cycles.length - shown)
  const subject = util === 'All' ? 'Household total' : util

  const lo = Math.min(...series)
  const hi = Math.max(...series)
  const pad = hi - lo < 1 ? 500 : (hi - lo) * 0.15
  const yMin = lo - pad
  const yMax = hi + pad
  const px = (i: number) => X0 + ((X1 - X0) * i) / (series.length - 1)
  const py = (v: number) => Y1 - ((v - yMin) / (yMax - yMin)) * (Y1 - Y0)
  const pts = series.map((v, i) => [px(i), py(v)] as const)
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${X1} ${Y1} L${pts[0][0].toFixed(1)} ${Y1} Z`

  const latest = series[series.length - 1]
  const avg = Math.round(series.reduce((a, v) => a + v, 0) / series.length)
  const hoverOn = hover != null && hover < pts.length
  const tipLeftPct = hoverOn ? Math.min(Math.max((pts[hover][0] / W) * 100, 10), 88) : 0

  return (
    <Card role="region" aria-label="Utility trends" className={className}>
      <div className="card-h flex-wrap items-start">
        <div>
          <h2 className="t-card">Utility trends</h2>
          <p className="t-cap c-2 mt-0.5">
            {subject} · last {shown} cycles
          </p>
        </div>
        <dl className="hstack gap-5">
          <div>
            <dt className="t-cap c-3">Latest</dt>
            <dd className="money lg">{formatCents(latest)}</dd>
          </div>
          <div>
            <dt className="t-cap c-3">Average</dt>
            <dd className="money lg">{formatCents(avg)}</dd>
          </div>
        </dl>
      </div>

      <div className="chips mb-4" role="group" aria-label="Utility shown">
        {chips.map(name => (
          <button
            key={name}
            type="button"
            aria-pressed={util === name}
            onClick={() => setUtil(name)}
            className={util === name ? 'chip on' : 'chip'}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`${subject} by cycle, ${labels[0].label} to ${labels[labels.length - 1].label}`}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ac)" stopOpacity="0.34" />
              <stop offset="1" stopColor="var(--ac)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[Y0, (Y0 + Y1) / 2, Y1].map(y => (
            <line key={y} x1={X0} y1={y} x2={X1} y2={y} stroke="var(--line)" />
          ))}
          <path d={areaPath} fill={`url(#${fillId})`} />
          <path d={linePath} fill="none" stroke="var(--ac)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map((p, i) => (
            <circle
              key={i}
              cx={p[0].toFixed(1)}
              cy={p[1].toFixed(1)}
              r={i === pts.length - 1 ? 6 : 4}
              fill={i === pts.length - 1 ? 'var(--ac-hi)' : 'var(--ac)'}
              stroke="var(--panel)"
              strokeWidth="2"
            />
          ))}
          {pts.map((p, i) => {
            const left = i === 0 ? X0 : (pts[i - 1][0] + p[0]) / 2
            const right = i === pts.length - 1 ? X1 : (p[0] + pts[i + 1][0]) / 2
            return (
              <rect
                key={i}
                x={left.toFixed(1)}
                y={0}
                width={(right - left).toFixed(1)}
                height={H}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            )
          })}
          {hoverOn && (
            <g className="pointer-events-none">
              <line
                x1={pts[hover][0].toFixed(1)}
                y1={Y0}
                x2={pts[hover][0].toFixed(1)}
                y2={Y1}
                stroke="var(--ac-line)"
                strokeDasharray="3 3"
              />
              <circle cx={pts[hover][0].toFixed(1)} cy={pts[hover][1].toFixed(1)} r={7} fill="var(--ac-hi)" stroke="var(--panel)" strokeWidth="2" />
            </g>
          )}
        </svg>
        {hoverOn && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-[10px] bg-[var(--panel)] px-3 py-1.5 whitespace-nowrap shadow-[var(--raise-sm)]"
            style={{ left: `${tipLeftPct.toFixed(1)}%` }}
          >
            <div className="money">{formatCents(series[hover])}</div>
            <div className="t-cap c-2">{labels[hover].label}</div>
          </div>
        )}
      </div>

      <div className="c-3 num flex justify-between px-1.5 text-[11px] leading-[14px]" aria-hidden="true">
        {labels.map(c => (
          <span key={c.cycleId}>{cycleTick(c.label)}</span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3.5">
        <label className="flex min-w-[220px] flex-1 items-center gap-3">
          <span className="t-cap c-2 shrink-0">Cycles shown</span>
          <input
            type="range"
            min={2}
            max={maxRange}
            step={1}
            value={shown}
            onChange={e => setRange(Number(e.target.value))}
            className="h-10 min-w-0 flex-1 cursor-pointer accent-[var(--ac)]"
          />
          <span className="t-cap c-3 num shrink-0">{shown}</span>
        </label>
        <span className="t-cap c-3 num">
          Low {formatCents(lo)} · High {formatCents(hi)}
        </span>
      </div>
    </Card>
  )
}

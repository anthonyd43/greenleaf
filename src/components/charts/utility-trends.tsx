'use client'

import { useState } from 'react'
import type { UtilityTrendData } from '@/lib/trends'
import { Card } from '@/components/ui/card'
import { formatCents } from '@/lib/money'

const W = 1000, H = 220
const X0 = 14, X1 = 986, Y0 = 24, Y1 = 196

/** 'July 2026' → 'Jul' */
function shortLabel(label: string) {
  return label.split(' ')[0].slice(0, 3)
}

export function UtilityTrends({ data }: { data: UtilityTrendData }) {
  const utilities = Object.keys(data.series).filter(k => k !== 'All')
  const chips = ['All', ...utilities]
  const maxRange = Math.min(12, data.cycles.length)
  const [util, setUtil] = useState('All')
  const [range, setRange] = useState(maxRange)
  const [hover, setHover] = useState<number | null>(null)

  if (data.cycles.length < 2) {
    return (
      <Card>
        <h2 className="t-card">Utility trends</h2>
        <p className="t-sm c-2 mt-2">Not enough cycles yet. Trends appear after two cycles.</p>
      </Card>
    )
  }

  const shown = Math.max(2, Math.min(range, maxRange))
  const full = data.series[util] ?? data.series.All
  const series = full.slice(data.cycles.length - shown)
  const labels = data.cycles.slice(data.cycles.length - shown)

  const lo = Math.min(...series)
  const hi = Math.max(...series)
  const pad = hi - lo < 1 ? 500 : (hi - lo) * 0.15
  const yMin = lo - pad
  const yMax = hi + pad
  const px = (i: number) => (series.length === 1 ? (X0 + X1) / 2 : X0 + ((X1 - X0) * i) / (series.length - 1))
  const py = (v: number) => Y1 - ((v - yMin) / (yMax - yMin)) * (Y1 - Y0)
  const pts = series.map((v, i) => [px(i), py(v)] as const)
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${X1} ${Y1} L${pts[0][0].toFixed(1)} ${Y1} Z`

  const latest = series[series.length - 1]
  const avg = Math.round(series.reduce((a, v) => a + v, 0) / series.length)
  const hoverOn = hover != null && hover < pts.length
  const tipLeftPct = hoverOn ? Math.min(Math.max((pts[hover][0] / W) * 100, 8), 82) : 0

  return (
    <Card>
      <div className="card-h flex-wrap items-start">
        <div>
          <h2 className="t-card">Utility trends</h2>
          <p className="t-cap c-2 mt-0.5">
            {util === 'All' ? 'Household total' : util} · last {shown} cycles
          </p>
        </div>
        <div className="hstack gap-5">
          <div>
            <div className="t-cap c-3">Latest</div>
            <div className="money">{formatCents(latest)}</div>
          </div>
          <div>
            <div className="t-cap c-3">Average</div>
            <div className="money">{formatCents(avg)}</div>
          </div>
        </div>
      </div>

      <div className="chips mb-4">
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
          aria-label={`${util === 'All' ? 'Household total' : util} by cycle, ${labels[0].label} to ${labels[labels.length - 1].label}`}
        >
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--accent-strong)" stopOpacity="0.38" />
              <stop offset="1" stopColor="var(--accent-strong)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[Y0, (Y0 + Y1) / 2, Y1].map(y => (
            <line key={y} x1={X0} y1={y} x2={X1} y2={y} stroke="var(--border-subtle)" />
          ))}
          <path d={areaPath} fill="url(#trendFill)" />
          <path d={linePath} fill="none" stroke="var(--accent-strong)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map((p, i) => (
            <circle
              key={i}
              cx={p[0].toFixed(1)}
              cy={p[1].toFixed(1)}
              r={i === pts.length - 1 ? 6 : 3.5}
              fill={i === pts.length - 1 ? 'var(--accent)' : 'var(--accent-strong)'}
              stroke="var(--bg-canvas)"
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
                stroke="var(--border-accent)"
                strokeDasharray="3 3"
              />
              <circle cx={pts[hover][0].toFixed(1)} cy={pts[hover][1].toFixed(1)} r={7} fill="var(--accent)" stroke="var(--bg-canvas)" strokeWidth="2" />
            </g>
          )}
        </svg>
        {hoverOn && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-sm)] border border-border-accent bg-[var(--bg-canvas-2)] px-3 py-1.5"
            style={{ left: `${tipLeftPct.toFixed(1)}%` }}
          >
            <div className="money">{formatCents(series[hover])}</div>
            <div className="t-cap c-2">{labels[hover].label}</div>
          </div>
        )}
      </div>

      <div className="c-3 flex justify-between px-1.5 text-[11px] leading-[14px]">
        {labels.map(c => (
          <span key={c.cycleId}>{shortLabel(c.label)}</span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle pt-3.5">
        <label className="flex min-w-[220px] flex-1 items-center gap-3">
          <span className="t-cap c-2 shrink-0">Cycles shown</span>
          <input
            type="range"
            min={2}
            max={maxRange}
            step={1}
            value={shown}
            onChange={e => setRange(Number(e.target.value))}
            className="h-10 min-w-0 flex-1 cursor-pointer accent-[var(--accent-strong)]"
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

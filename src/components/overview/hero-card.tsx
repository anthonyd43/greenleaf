import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { listMonthDays, type AbsRange } from '@/lib/absence-month'
import { formatCents } from '@/lib/money'

function presence(ranges: AbsRange[], month: string | null) {
  if (!month) return null
  const away = listMonthDays(ranges, month).length
  if (away === 0) return 'Home all month'
  return `Away ${away} day${away === 1 ? '' : 's'}`
}

export function HeroCard({
  label,
  estimate,
  meId,
  month,
  housemates,
  dues,
  absences,
  totalCents,
  billCount,
  confirmedCount,
  previous,
}: {
  label: string
  estimate: boolean
  meId: number | undefined
  month: string | null
  housemates: { id: number; name: string }[]
  dues: { housemateId: number; amountDueCents: number }[]
  absences: (AbsRange & { housemateId: number })[]
  totalCents: number
  billCount: number
  confirmedCount: number
  /** The viewer's dues in the cycle before this one, when they are stored. */
  previous: { name: string; cents: number } | null
}) {
  const dueOf = (id: number) => dues.find(d => d.housemateId === id)?.amountDueCents
  const share = meId == null ? undefined : dueOf(meId)
  const delta = share != null && previous ? share - previous.cents : null
  const Arrow = delta != null && delta < 0 ? ArrowDownRight : ArrowUpRight
  // The viewer comes first, so their segment leads the bar.
  const people = [...housemates].sort((a, b) => Number(b.id === meId) - Number(a.id === meId))

  return (
    <Card variant="accent" role="region" aria-label={label} className="flex flex-col gap-4 p-6 max-desk:p-4">
      <div className="between">
        <h2 className="t-over">{estimate ? 'Your share · estimate' : 'Your share'}</h2>
        {delta != null && previous && (
          <span className="t-cap c-2 flex items-center gap-1">
            {delta === 0 ? (
              `Same as ${previous.name}`
            ) : (
              <>
                <Arrow className="ic s14" aria-hidden="true" />
                <span className="num font-medium">{formatCents(Math.abs(delta))}</span>
                <span className="max-desk:sr-only">
                  {delta < 0 ? 'less' : 'more'} than {previous.name}
                </span>
              </>
            )}
          </span>
        )}
      </div>
      <div>
        <div className="t-hero">{share == null ? '—' : formatCents(share)}</div>
        <p className="c-2 mt-1.5">
          of <span className="num text-tx font-medium">{formatCents(totalCents)}</span> household total
          {' · '}
          {billCount === 0 ? 'no bills in yet' : `${confirmedCount} of ${billCount} bills confirmed`}
        </p>
      </div>
      <div className="split" aria-hidden="true">
        {people.map(h => (
          <i key={h.id} className={h.id === meId ? 'me' : undefined} style={{ flex: dueOf(h.id) ?? 0 }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-3 max-desk:gap-x-4 max-desk:gap-y-1.5">
        {people.map(h => {
          const me = h.id === meId
          const note = presence(absences.filter(a => a.housemateId === h.id), month)
          return (
            <li key={h.id} className="flex min-w-24 flex-1 flex-col gap-1 max-desk:min-w-0 max-desk:flex-none max-desk:flex-row max-desk:items-center max-desk:gap-1.5">
              <span className="flex items-center gap-1.5">
                <span className={me ? 'dot me' : 'dot'} aria-hidden="true" />
                <span className="font-medium max-desk:font-normal">{me ? 'You' : h.name.split(' ')[0]}</span>
              </span>
              <span className="money">{formatCents(dueOf(h.id) ?? 0)}</span>
              {note && <span className="t-cap c-3 max-desk:hidden">{note}</span>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

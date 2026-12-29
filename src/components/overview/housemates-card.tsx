import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { listMonthDays, type AbsRange } from '@/lib/absence-month'
import { formatCents } from '@/lib/money'

function presence(ranges: AbsRange[], month: string | null) {
  if (!month) return null
  const away = listMonthDays(ranges, month).length
  if (away === 0) return 'home all month'
  return `away ${away} day${away === 1 ? '' : 's'}`
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function HousematesCard({
  caption,
  month,
  housemates,
  dues,
  absences,
  meId,
}: {
  caption: string
  month: string | null
  housemates: { id: number; name: string }[]
  dues: { housemateId: number; amountDueCents: number }[]
  absences: (AbsRange & { housemateId: number })[]
  meId: number | undefined
}) {
  return (
    <Card>
      <div className="card-h">
        <h2 className="t-card">Housemates</h2>
        <span className="t-cap c-3">{caption}</span>
      </div>
      <div className="stack gap-3.5">
        {housemates.map(h => {
          const isMe = h.id === meId
          const days = presence(absences.filter(a => a.housemateId === h.id), month)
          const note = [isMe ? 'you' : null, days].filter(Boolean).join(' · ')
          return (
            <div key={h.id} className="hstack">
              <Avatar name={h.name} me={isMe} />
              <div className="min-w-0 flex-1">
                <div className="t-strong truncate">{h.name.split(' ')[0]}</div>
                {note && <div className="t-cap c-2 truncate">{capitalize(note)}</div>}
              </div>
              <span className="money">
                {formatCents(dues.find(d => d.housemateId === h.id)?.amountDueCents ?? 0)}
              </span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

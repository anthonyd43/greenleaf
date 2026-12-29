import { Card } from '@/components/ui/card'
import { cycleTotalCents, isPersonalUtility } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import type { listBills } from '@/lib/queries'

type BillRow = Awaited<ReturnType<typeof listBills>>[number]

const BAR_COLORS = [
  'bg-[var(--accent)]',
  'bg-accent-strong',
  'bg-accent-deep',
  'bg-status-requested',
  'bg-ink-3',
]

/** Why personal bills are missing from the bars. null when the cycle has none. */
function personalNote(confirmed: BillRow[]) {
  const personal = confirmed.filter(r => isPersonalUtility(r.utility))
  if (personal.length === 0) return null
  const amount = formatCents(personal.reduce((sum, r) => sum + r.bill.amountCents, 0))
  const targetId = personal[0].utility.deductFromUtilityId
  const target = personal.every(r => r.utility.deductFromUtilityId === targetId)
    ? confirmed.find(r => r.utility.id === targetId)?.utility.name
    : undefined
  return target
    ? `Personal bills (${amount}) are metered inside ${target} and billed to their owner, so they are not added again.`
    : `Personal bills (${amount}) are billed to their owner and left out of this total.`
}

export function SpendingCard({ caption, rows }: { caption?: string; rows: BillRow[] }) {
  const confirmed = rows.filter(r => r.bill.status === 'confirmed')
  const total = cycleTotalCents(rows)
  const byUtility = [...confirmed
    .filter(r => !isPersonalUtility(r.utility))
    .reduce(
      (sums, r) => sums.set(r.utility.name, (sums.get(r.utility.name) ?? 0) + r.bill.amountCents),
      new Map<string, number>(),
    )]
    .sort((a, b) => b[1] - a[1])
  const note = personalNote(confirmed)

  return (
    <Card>
      <div className="card-h">
        <div>
          <h2 className="t-card">Where it went</h2>
          {caption && <p className="t-cap c-3">{caption}</p>}
        </div>
        <span className="money">{formatCents(total)}</span>
      </div>
      <div className="stack gap-3.5">
        {byUtility.length === 0 && <p className="t-sm c-2">No confirmed bills in this cycle.</p>}
        {byUtility.map(([name, cents], i) => (
          <div key={name}>
            <div className="between t-sm mb-1.5">
              <span>{name}</span>
              <span className="num c-2">{formatCents(cents)}</span>
            </div>
            <div className="bar">
              <i
                className={BAR_COLORS[Math.min(i, BAR_COLORS.length - 1)]}
                style={{ width: `${Math.max(3, Math.round((cents / total) * 100))}%` }}
              />
            </div>
          </div>
        ))}
        {note && <p className="t-cap c-3">{note}</p>}
      </div>
    </Card>
  )
}

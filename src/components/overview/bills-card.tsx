import Link from 'next/link'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { IconSquare } from '@/components/ui/icon-square'
import { isPersonalUtility } from '@/lib/cycle-total'
import { formatDay, formatRange } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import type { listBills } from '@/lib/queries'

type BillRow = Awaited<ReturnType<typeof listBills>>[number]

function describe({ bill, utility }: BillRow, housemates: { id: number; name: string }[]) {
  if (isPersonalUtility(utility)) {
    const owner = housemates.find(h => h.id === utility.ownerId)?.name.split(' ')[0]
    return `Billed to ${owner ?? 'its owner'} · not in the total`
  }
  const period =
    (bill.splitOverride ?? utility.splitMethod) === 'even'
      ? 'Split evenly'
      : bill.usageStart && bill.usageEnd
        ? formatRange(bill.usageStart, bill.usageEnd)
        : bill.usagePeriodText
  const paidOn = bill.paymentDate ? `paid ${formatDay(bill.paymentDate)}` : null
  return [period, paidOn].filter(Boolean).join(' · ') || 'No usage period'
}

export function BillsCard({
  cycleId,
  rows,
  housemates,
}: {
  cycleId: number
  rows: BillRow[]
  housemates: { id: number; name: string }[]
}) {
  // Shared bills first, largest first; personal bills close the list.
  const ordered = [...rows].sort(
    (a, b) =>
      Number(isPersonalUtility(a.utility)) - Number(isPersonalUtility(b.utility)) ||
      b.bill.amountCents - a.bill.amountCents,
  )
  const drafts = rows.filter(r => r.bill.status === 'draft').length
  return (
    <Card flush>
      <div className="card-h">
        <h2 className="t-card">Bills this cycle</h2>
        <Link href="/bills" className="link">All bills</Link>
      </div>
      <div className="rows border-t border-border-subtle">
        {rows.length === 0 && (
          <div className="row">
            <span className="c-2 t-sm grow">No bills yet this cycle.</span>
            <Link href="/bills?add=1" className="link">Add the first one</Link>
          </div>
        )}
        {ordered.map(row => (
          <Link key={row.bill.id} href={`/bills/${row.bill.id}`} className="row">
            <IconSquare name={row.utility.name} />
            <div className="grow">
              <div className="title">{row.utility.name}</div>
              <div className="meta">{describe(row, housemates)}</div>
            </div>
            {row.bill.status === 'draft' && <Badge variant="draft">Draft</Badge>}
            {isPersonalUtility(row.utility) && (
              <Badge variant="personal" className="only-d">Personal</Badge>
            )}
            <span className="money">{formatCents(row.bill.amountCents)}</span>
            <ChevronRight className="ic s16 c-3" />
          </Link>
        ))}
      </div>
      <div className="card-f">
        <span className="t-cap c-3">
          {rows.length} bill{rows.length === 1 ? '' : 's'}
          {rows.length > 0 && (drafts === 0 ? ' · all confirmed' : ` · ${drafts} not confirmed`)}
        </span>
        <Link href={`/cycles/${cycleId}`} className="link">
          View splits
          <ArrowRight className="ic s14" />
        </Link>
      </div>
    </Card>
  )
}

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { IconSquare } from '@/components/ui/icon-square'
import { isPersonalUtility } from '@/lib/cycle-total'
import { formatDay, formatRange } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import type { listBills } from '@/lib/queries'

type BillRow = Awaited<ReturnType<typeof listBills>>[number]

function describe({ bill, utility }: BillRow, housemates: { id: number; name: string }[]) {
  const usage =
    bill.usageStart && bill.usageEnd ? formatRange(bill.usageStart, bill.usageEnd) : (bill.usagePeriodText ?? '—')
  const owner = housemates.find(h => h.id === utility.ownerId)?.name.split(' ')[0]
  const split = isPersonalUtility(utility)
    ? `Billed to ${owner ?? 'its owner'}`
    : (bill.splitOverride ?? utility.splitMethod) === 'even'
      ? 'Split evenly'
      : 'By days home'
  return { usage, split }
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
  const ordered = [...rows].sort(
    (a, b) =>
      Number(isPersonalUtility(a.utility)) - Number(isPersonalUtility(b.utility)) ||
      b.bill.amountCents - a.bill.amountCents,
  )
  const drafts = rows.filter(r => r.bill.status === 'draft').length
  const personal = rows.some(r => isPersonalUtility(r.utility))
  return (
    <Card flush role="region" aria-label="Bills this cycle" className="@container">
      <div className="card-h">
        <h2 className="t-card">Bills this cycle</h2>
        <Link href="/bills" className="link max-desk:py-2">
          All bills
          <ArrowRight className="ic s14" aria-hidden="true" />
        </Link>
      </div>
      {rows.length > 0 && (
        <div className="th hidden @[520px]:flex" aria-hidden="true">
          <span className="flex-1">Utility</span>
          <span className="w-28">Usage</span>
          <span className="w-28">Split</span>
          <span className="w-20 text-right">Amount</span>
        </div>
      )}
      <div className="rows border-t border-line">
        {rows.length === 0 && (
          <div className="row">
            <span className="c-2 grow">No bills yet this cycle.</span>
            <Link href="/bills?add=1" className="link">Add the first one</Link>
          </div>
        )}
        {ordered.map(row => {
          const { usage, split } = describe(row, housemates)
          const paid = row.bill.paymentDate ? ` · paid ${formatDay(row.bill.paymentDate)}` : ''
          return (
            <Link key={row.bill.id} href={`/bills/${row.bill.id}`} className="row">
              <IconSquare name={row.utility.name} small />
              <span className="grow">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="title">{row.utility.name}</span>
                  {row.bill.status === 'draft' && <Badge variant="draft">Draft</Badge>}
                  {isPersonalUtility(row.utility) && <Badge variant="personal">Personal</Badge>}
                </span>
                <span className="meta block @[520px]:hidden">{split + paid}</span>
              </span>
              <span className="c-2 num hidden w-28 truncate @[520px]:block">{usage}</span>
              <span className="c-2 hidden w-28 truncate @[520px]:block">{split}</span>
              <span className="money min-w-20 text-right">{formatCents(row.bill.amountCents)}</span>
            </Link>
          )
        })}
      </div>
      <div className="card-f">
        <span>
          {rows.length} bill{rows.length === 1 ? '' : 's'}
          {rows.length > 0 && (drafts === 0 ? ' · all confirmed' : ` · ${drafts} not confirmed`)}
          {personal && ' · personal bills go to their owner'}
        </span>
        <Link href={`/cycles/${cycleId}`} className="link max-desk:py-2">
          View splits
          <ArrowRight className="ic s14" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}

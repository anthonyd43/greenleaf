import Link from 'next/link'
import { ArrowRight, ReceiptText } from 'lucide-react'
import { AddBillForm } from '@/components/add-bill-form'
import { BillRow } from '@/components/bills/bill-row'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { labelToMonth } from '@/lib/cycle-month'
import { cycleTotalCents } from '@/lib/cycle-total'
import { formatMonth } from '@/lib/dates'
import { lastAmountsByUtility } from '@/lib/last-bill'
import { formatCents } from '@/lib/money'
import { getOpenCycle, listBills, listCycles, listHousemates, listUtilities } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'

export const dynamic = 'force-dynamic'

/** 'Dec 2026' → 'December 2026'; a label with no month in it stays as it is. */
function cycleName(label: string): string {
  const month = labelToMonth(label)
  return month ? formatMonth(month) : label
}

export default async function BillsPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>
}) {
  const { add } = await searchParams
  const [open, utilities, cycles, rows, mates] = await Promise.all([
    getOpenCycle(), listUtilities(), listCycles(), listBills(), listHousemates(),
  ])

  if (!open) {
    // Newest first.
    const latest = cycles[0]
    return (
      <>
        <PageHeader title="Bills" sub="No open cycle" />
        <StartCycleCard />
        <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <ReceiptText className="c-3 size-8" aria-hidden="true" />
          <h2 className="t-card">Nothing to log yet</h2>
          <p className="t-sm c-2 max-w-sm">
            Bills are logged against the open cycle. Start one and the add-bill form appears here.
          </p>
          {latest && (
            <Link href={`/cycles/${latest.id}`} className="link max-rail:min-h-10">
              See {cycleName(latest.label)}
              <ArrowRight className="ic s14" />
            </Link>
          )}
        </Card>
      </>
    )
  }

  const openRows = rows.filter(r => r.bill.cycleId === open.id)
  const drafts = openRows.filter(r => r.bill.status === 'draft').length
  const name = cycleName(open.label)
  const status = CYCLE_STATUS[open.status]

  return (
    <>
      <PageHeader title="Bills" sub={`${name} · ${status.label.toLowerCase()} · splits update as you log bills`} />

      <AddBillForm
        cycle={{ id: open.id, label: open.label }}
        utilities={utilities.map(u => ({ id: u.id, name: u.name }))}
        lastAmounts={lastAmountsByUtility(rows.map(r => r.bill), cycles, open.id)}
        defaultOpen={add === '1'}
      >
        <Card flush role="region" aria-label={`${name} bills`}>
          <div className="card-h">
            <div className="hstack">
              <h2 className="t-section">{name}</h2>
              <Badge variant={status.badge}>{status.label}</Badge>
            </div>
            <span className="money lg">{formatCents(cycleTotalCents(openRows))}</span>
          </div>
          <div className="rows border-t border-border-subtle">
            {openRows.map(row => (
              <BillRow
                key={row.bill.id}
                row={row}
                ownerName={mates.find(h => h.id === row.utility.ownerId)?.name.split(' ')[0]}
              />
            ))}
            {openRows.length === 0 && <p className="row c-2 t-sm min-h-16">No bills yet this cycle.</p>}
          </div>
          <div className="card-f">
            <span className="t-cap c-3">
              {openRows.length} bill{openRows.length === 1 ? '' : 's'}
              {drafts > 0 ? ` · ${drafts} draft` : openRows.length > 0 ? ' · all confirmed' : ''}
            </span>
            <Link href={`/cycles/${open.id}`} className="link max-rail:min-h-10">
              View splits
              <ArrowRight className="ic s14" />
            </Link>
          </div>
        </Card>
        <Link href="/cycles" className="link self-center max-rail:min-h-10">
          Earlier months are in Cycles
          <ArrowRight className="ic s14" />
        </Link>
      </AddBillForm>
    </>
  )
}

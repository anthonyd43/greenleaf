import Link from 'next/link'
import { ArrowRight, ReceiptText } from 'lucide-react'
import { AddBillForm } from '@/components/add-bill-form'
import { BillRow } from '@/components/bills/bill-row'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { cycleName } from '@/lib/cycle-month'
import { cycleTotalCents, isPersonalUtility } from '@/lib/cycle-total'
import { isRetiredUtility } from '@/lib/household'
import { lastAmountsByUtility } from '@/lib/last-bill'
import { formatCents } from '@/lib/money'
import { getOpenCycle, listBills, listCycles, listHousemates, listUtilities } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'

export const dynamic = 'force-dynamic'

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
    const latest = cycles[0]
    return (
      <div className="page">
        <PageHeader title="Bills" sub="No open cycle" />
        <StartCycleCard />
        <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <span className="tile" aria-hidden="true">
            <ReceiptText className="ic" />
          </span>
          <h2 className="t-card">Nothing to log yet</h2>
          <p className="c-2 max-w-sm">
            Bills are logged against the open cycle. Start one and the add-bill form appears here.
          </p>
          {latest && (
            <Link href={`/cycles/${latest.id}`} className="link max-desk:min-h-10">
              See {cycleName(latest.label)}
              <ArrowRight className="ic s14" />
            </Link>
          )}
        </Card>
      </div>
    )
  }

  const openRows = rows.filter(r => r.bill.cycleId === open.id)
  const drafts = openRows.filter(r => r.bill.status === 'draft').length
  const name = cycleName(open.label)
  const status = CYCLE_STATUS[open.status]
  const activeIds = new Set(mates.map(h => h.id))
  const total = cycleTotalCents(openRows)

  // Largest first within each group.
  const byAmount = [...openRows].sort((a, b) => b.bill.amountCents - a.bill.amountCents)
  const personal = byAmount.filter(r => isPersonalUtility(r.utility))
  const groups = [
    { key: 'shared', rows: byAmount.filter(r => !isPersonalUtility(r.utility)), cents: total, note: '' },
    {
      key: 'personal',
      rows: personal,
      cents: personal.filter(r => r.bill.status === 'confirmed').reduce((a, r) => a + r.bill.amountCents, 0),
      note: ' · billed to their owner, not in the total',
    },
  ].filter(g => g.rows.length > 0)

  return (
    <div className="page">
      <PageHeader
        title="Bills"
        sub={`${name} · splits update as you log bills`}
        action={
          <div className="text-right max-desk:text-left">
            <div className="t-cap c-3">Household total</div>
            <div className="money lg">{formatCents(total)}</div>
          </div>
        }
      />

      <AddBillForm
        cycle={{ id: open.id, label: open.label }}
        utilities={utilities.filter(u => !isRetiredUtility(u, activeIds)).map(u => ({ id: u.id, name: u.name }))}
        lastAmounts={lastAmountsByUtility(rows.map(r => r.bill), cycles, open.id)}
        defaultOpen={add === '1'}
      >
        <Card flush role="region" aria-label={`${name} bills`} className="@container">
          <div className="card-h">
            <div className="hstack gap-2">
              <h2 className="t-card">{name}</h2>
              <Badge variant={status.badge}>{status.label}</Badge>
            </div>
            {openRows.length > 0 && <span className="t-cap c-3">Sorted by amount</span>}
          </div>
          {openRows.length > 0 && (
            <div className="th hidden @[660px]:flex" aria-hidden="true">
              <span className="flex-1">Utility</span>
              <span className="w-[104px]">Usage</span>
              <span className="w-14">Paid</span>
              <span className="w-[104px]">Split</span>
              <span className="w-[84px] text-right">Amount</span>
              <span className="w-[60px]" />
            </div>
          )}
          {groups.map(group => (
            <div key={group.key}>
              <div className="grp">
                <span>
                  {group.key === 'shared' ? 'Shared' : 'Personal'} · {group.rows.length}{' '}
                  {group.rows.length === 1 ? 'bill' : 'bills'}
                  {group.note}
                </span>
                <span className="num">{formatCents(group.cents)}</span>
              </div>
              <div className="rows border-t border-line">
                {group.rows.map(row => (
                  <BillRow
                    key={row.bill.id}
                    row={row}
                    ownerName={mates.find(h => h.id === row.utility.ownerId)?.name.split(' ')[0]}
                  />
                ))}
              </div>
            </div>
          ))}
          {openRows.length === 0 && <p className="row tall c-2 border-t border-line">No bills yet this cycle.</p>}
          <div className="card-f">
            <span>
              {openRows.length} bill{openRows.length === 1 ? '' : 's'}
              {drafts > 0 ? ` · ${drafts} draft` : openRows.length > 0 ? ' · all confirmed' : ''}
            </span>
            <Link href={`/cycles/${open.id}`} className="link max-desk:min-h-10">
              View splits
              <ArrowRight className="ic s14" />
            </Link>
          </div>
        </Card>
        <Link href="/cycles" className="link self-center max-desk:min-h-10">
          Earlier months are in Cycles
          <ArrowRight className="ic s14" />
        </Link>
      </AddBillForm>
    </div>
  )
}

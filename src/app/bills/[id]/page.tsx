import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Lock } from 'lucide-react'
import { BillSummary } from '@/components/bills/bill-summary'
import { EditBillForm } from '@/components/bills/edit-bill-form'
import { SplitPanel } from '@/components/bills/split-panel'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Crumbs } from '@/components/ui/crumbs'
import { PageHeader } from '@/components/ui/page-header'
import { cycleName, cycleShortName } from '@/lib/cycle-month'
import { formatDay } from '@/lib/dates'
import { isRetiredUtility } from '@/lib/household'
import { lastAmountsByUtility } from '@/lib/last-bill'
import { getBill, getCycleBreakdown, listBills, listCycles, listHousemates, listUtilities } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

export default async function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const billId = Number(id)
  if (!Number.isInteger(billId)) notFound()
  const row = await getBill(billId)
  if (!row) notFound()
  const [data, utilities, mates, viewer, cycles, allBills] = await Promise.all([
    getCycleBreakdown(row.bill.cycleId), listUtilities(), listHousemates(), getViewer(), listCycles(), listBills(),
  ])
  if (!data) notFound()

  const { bill, utility } = row
  const { cycle } = data
  const name = cycleName(cycle.label)
  const locked = cycle.status !== 'open'
  const activeIds = new Set(mates.map(h => h.id))
  const options = utilities.filter(u => u.id === bill.utilityId || !isRetiredUtility(u, activeIds))
  const earlier = cycles.filter(c => c.cycleNumber < cycle.cycleNumber)
  const last = lastAmountsByUtility(allBills.map(r => r.bill), earlier, cycle.id)[utility.id]

  const split = utility.ownerId != null
    ? 'personal bill'
    : (bill.splitOverride ?? utility.splitMethod) === 'even' ? 'split evenly' : 'split by days home'
  const header = {
    crumb: (
      <Crumbs
        trail={[{ href: '/bills', label: 'Bills' }, { href: `/cycles/${cycle.id}`, label: name }]}
        current={utility.name}
      />
    ),
    title: utility.name,
    badge: bill.status === 'draft'
      ? <Badge variant="draft">Draft</Badge>
      : <Badge variant="neutral">Confirmed</Badge>,
    sub: `${bill.paymentDate ? `Paid ${formatDay(bill.paymentDate)}` : 'No payment date'} · ${split}`,
  }
  const panel = <SplitPanel data={data} billId={billId} cycleName={name} viewerId={viewer?.housemate?.id} />

  if (!locked) {
    return (
      <div className="page">
        <EditBillForm key={bill.id} row={row} utilities={options} header={header} last={last} aside={panel} />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader {...header} />
      <Card className="flex items-center gap-4 max-desk:flex-wrap max-desk:items-start max-desk:gap-3">
        <span className="tile" aria-hidden="true">
          <Lock className="ic" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="t-card">
            {name} is {CYCLE_STATUS[cycle.status === 'settled' ? 'settled' : 'finalized'].label.toLowerCase()}, so its bills are locked.
          </p>
          <p className="c-2 mt-1">
            The cycle must be reopened to change this bill. Reopening clears paid and requested marks.
          </p>
        </div>
        <Link href={`/cycles/${cycle.id}`} className="btn max-desk:w-full">
          Go to {cycleShortName(cycle.label)}
          <ArrowRight className="ic s14" />
        </Link>
      </Card>
      <div className="cols">
        <div className="col">
          <BillSummary row={row} />
        </div>
        <div className="side">{panel}</div>
      </div>
    </div>
  )
}

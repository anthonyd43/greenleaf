import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import { BillSummary } from '@/components/bills/bill-summary'
import { EditBillForm } from '@/components/bills/edit-bill-form'
import { SplitPanel } from '@/components/bills/split-panel'
import { Card } from '@/components/ui/card'
import { cycleName, cycleShortName } from '@/lib/cycle-month'
import { isRetiredUtility } from '@/lib/household'
import { getBill, getCycleBreakdown, listHousemates, listUtilities } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

export default async function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const billId = Number(id)
  if (!Number.isInteger(billId)) notFound()
  const row = await getBill(billId)
  if (!row) notFound()
  const [data, utilities, mates, viewer] = await Promise.all([
    getCycleBreakdown(row.bill.cycleId), listUtilities(), listHousemates(), getViewer(),
  ])
  if (!data) notFound()

  const { cycle } = data
  const name = cycleName(cycle.label)
  const locked = cycle.status !== 'open'
  const activeIds = new Set(mates.map(h => h.id))
  const options = utilities.filter(u => u.id === row.bill.utilityId || !isRetiredUtility(u, activeIds))

  return (
    <>
      <div className="page-h">
        <div>
          <Link href="/bills" className="link mb-2 max-desk:min-h-10">
            <ArrowLeft className="ic s14" />
            Bills
          </Link>
          <h1 className="t-title">Edit bill</h1>
          <p className="sub">{row.utility.name} · {name}</p>
        </div>
      </div>

      {locked && (
        <Card className="flex items-center gap-4 max-desk:flex-wrap max-desk:items-start max-desk:gap-3">
          <span className="tile">
            <Lock className="ic" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="t-card">
              {name} is {CYCLE_STATUS[cycle.status === 'settled' ? 'settled' : 'finalized'].label.toLowerCase()}, so its bills are locked.
            </p>
            <p className="t-sm c-2 mt-1">
              The cycle must be reopened to change this bill. Reopening clears paid and requested marks.
            </p>
          </div>
          <Link href={`/cycles/${cycle.id}`} className="btn glassy max-desk:w-full">
            Go to {cycleShortName(cycle.label)}
            <ArrowRight className="ic s16" />
          </Link>
        </Card>
      )}

      <div className="cols">
        <div className="col">
          {locked ? <BillSummary row={row} /> : <EditBillForm key={row.bill.id} row={row} utilities={options} />}
        </div>
        <div className="side desk:w-[380px]">
          <SplitPanel data={data} billId={billId} cycleName={name} viewerId={viewer?.housemate?.id} />
        </div>
      </div>
    </>
  )
}

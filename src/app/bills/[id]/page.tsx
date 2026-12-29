import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import { BillSummary } from '@/components/bills/bill-summary'
import { EditBillForm } from '@/components/bills/edit-bill-form'
import { SplitPanel } from '@/components/bills/split-panel'
import { Card } from '@/components/ui/card'
import { labelToMonth } from '@/lib/cycle-month'
import { formatMonth } from '@/lib/dates'
import { getBill, getCycleBreakdown, listUtilities } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

export default async function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const billId = Number(id)
  if (!Number.isInteger(billId)) notFound()
  const row = await getBill(billId)
  if (!row) notFound()
  const [data, utilities, viewer] = await Promise.all([
    getCycleBreakdown(row.bill.cycleId), listUtilities(), getViewer(),
  ])
  if (!data) notFound()

  const { cycle } = data
  const month = labelToMonth(cycle.label)
  const cycleName = month ? formatMonth(month) : cycle.label
  const locked = cycle.status !== 'open'

  return (
    <>
      <div className="page-h">
        <div>
          <Link href="/bills" className="link mb-2 max-rail:min-h-10">
            <ArrowLeft className="ic s14" />
            Bills
          </Link>
          <h1 className="t-title">Edit bill</h1>
          <p className="sub">{row.utility.name} · {cycleName}</p>
        </div>
      </div>

      {locked && (
        <Card className="flex items-center gap-4 max-rail:flex-wrap max-rail:items-start max-rail:gap-3">
          <span className="tile">
            <Lock className="ic" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="t-card">
              {cycleName} is {CYCLE_STATUS[cycle.status === 'settled' ? 'settled' : 'finalized'].label.toLowerCase()}, so its bills are locked.
            </p>
            <p className="t-sm c-2 mt-1">
              The cycle must be reopened to change this bill. Reopening clears paid and requested marks.
            </p>
          </div>
          <Link href={`/cycles/${cycle.id}`} className="btn glassy max-rail:min-h-10 max-rail:w-full">
            Go to {month ? cycleName.split(' ')[0] : 'cycle'}
            <ArrowRight className="ic s16" />
          </Link>
        </Card>
      )}

      <div className="cols">
        <div className="col">
          {locked ? <BillSummary row={row} /> : <EditBillForm key={row.bill.id} row={row} utilities={utilities} />}
        </div>
        <div className="side rail:w-[380px]">
          <SplitPanel data={data} billId={billId} cycleName={cycleName} viewerId={viewer?.housemate?.id} />
        </div>
      </div>
    </>
  )
}

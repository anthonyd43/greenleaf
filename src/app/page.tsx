import { UtilityTrends } from '@/components/charts/utility-trends'
import { BillsCard } from '@/components/overview/bills-card'
import { HeroCard } from '@/components/overview/hero-card'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { DaysLeft } from '@/components/ui/days-left'
import { PageHeader } from '@/components/ui/page-header'
import { cycleName, cycleShortName, labelToMonth } from '@/lib/cycle-month'
import { cycleTotalCents } from '@/lib/cycle-total'
import {
  getCycleBreakdown, getOpenCycle, getUtilityTrends, listAbsences, listCycles, listPayments,
} from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

export default async function Overview() {
  const [viewer, cycles, open, trends, absenceRows] = await Promise.all([
    getViewer(), listCycles(), getOpenCycle(), getUtilityTrends(), listAbsences(),
  ])

  const current = open ?? cycles[0]
  const data = current ? await getCycleBreakdown(current.id) : null
  if (!data) {
    return (
      <div className="page">
        <PageHeader title="Overview" sub="No cycles yet. Start the first one, then add its bills." />
        <StartCycleCard />
      </div>
    )
  }

  const { cycle, billRows, housemates, dues } = data
  const isOpen = cycle.status === 'open'
  const meId = viewer?.housemate?.id
  const lastClosed = cycles.find(c => c.status !== 'open' && c.cycleNumber < cycle.cycleNumber)
  const lastPayments = isOpen && lastClosed ? await listPayments(lastClosed.id) : []
  const myLast = lastPayments.find(p => p.housemateId === meId)
  const month = labelToMonth(cycle.label)
  const name = cycleName(cycle.label)
  const status = CYCLE_STATUS[cycle.status]

  return (
    <div className="page">
      <PageHeader
        title={name}
        badge={<Badge variant={status.badge}>{status.label}</Badge>}
        sub={
          isOpen ? (
            <>
              Cycle #{cycle.cycleNumber}
              {month && <DaysLeft month={month} />}
              <span className="max-desk:hidden"> · your estimate updates as bills and absences change</span>
            </>
          ) : (
            `Cycle #${cycle.cycleNumber} · no open cycle`
          )
        }
        action={<div className="max-desk:hidden"><CycleStepper status={cycle.status} /></div>}
      />

      {!isOpen && <StartCycleCard />}

      <div className="grid items-start gap-6 max-desk:gap-[18px] wide:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* One column until `wide`, where the share and the trend stack on the left of the bills. */}
        <div className="flex min-w-0 flex-col gap-6 max-wide:contents">
          <HeroCard
            label={`Your share of ${name}`}
            estimate={isOpen || data.estimated}
            meId={meId}
            month={month}
            housemates={housemates}
            dues={dues}
            absences={absenceRows.map(r => r.absence)}
            totalCents={cycleTotalCents(billRows)}
            billCount={billRows.length}
            confirmedCount={billRows.filter(r => r.bill.status === 'confirmed').length}
            previous={lastClosed && myLast ? { name: cycleShortName(lastClosed.label), cents: myLast.amountDueCents } : null}
          />
          <UtilityTrends data={trends} className="max-wide:order-last" />
        </div>
        <BillsCard cycleId={cycle.id} rows={billRows} housemates={housemates} />
      </div>
    </div>
  )
}

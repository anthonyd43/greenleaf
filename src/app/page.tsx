import Link from 'next/link'
import { Plus } from 'lucide-react'
import { UtilityTrends } from '@/components/charts/utility-trends'
import { BillsCard } from '@/components/overview/bills-card'
import { HeroCard } from '@/components/overview/hero-card'
import { HousematesCard } from '@/components/overview/housemates-card'
import { QuickActions } from '@/components/overview/quick-actions'
import { SpendingCard } from '@/components/overview/spending-card'
import { ToCollectCard } from '@/components/overview/to-collect-card'
import { StartCycleCard } from '@/components/start-cycle-card'
import { PageHeader } from '@/components/ui/page-header'
import { daysLeftInMonth, labelToMonth } from '@/lib/cycle-month'
import { cycleTotalCents } from '@/lib/cycle-total'
import { formatMonth } from '@/lib/dates'
import {
  getCycleBreakdown, getOpenCycle, getUtilityTrends, listAbsences, listCycles, listPayments,
} from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

function cycleName(label: string) {
  const month = labelToMonth(label)
  return month ? formatMonth(month) : label
}

export default async function Overview() {
  const [viewer, cycles, open, trends, absenceRows] = await Promise.all([
    getViewer(), listCycles(), getOpenCycle(), getUtilityTrends(), listAbsences(),
  ])
  const title = viewer ? `Hello, ${viewer.firstName}` : 'Hello'

  // Newest first, so this is the open cycle or else the last one that ran.
  const current = open ?? cycles[0]
  const data = current ? await getCycleBreakdown(current.id) : null
  if (!data) {
    return (
      <>
        <PageHeader title={title} sub="No cycles yet. Start the first one, then add its bills." />
        <StartCycleCard />
      </>
    )
  }

  const { cycle, billRows, housemates, dues } = data
  const isOpen = cycle.status === 'open'
  const lastClosed = cycles.find(c => c.status !== 'open')
  const lastPayments = lastClosed ? await listPayments(lastClosed.id) : []
  const meId = viewer?.housemate?.id

  const month = labelToMonth(cycle.label)
  const name = cycleName(cycle.label)
  const shortName = month ? name.split(' ')[0] : name
  const daysLeft = month ? daysLeftInMonth(month, new Date().toISOString().slice(0, 10)) : null
  const sub = isOpen
    ? [name, `cycle #${cycle.cycleNumber}`, daysLeft != null ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : null]
        .filter(Boolean).join(' · ')
    : `No open cycle · ${name} is ${CYCLE_STATUS[cycle.status].label.toLowerCase()}`

  return (
    <>
      <PageHeader
        title={title}
        sub={sub}
        action={isOpen && (
          <Link href="/bills?add=1" className="btn glassy only-d">
            <Plus className="ic s16" />
            Add bill
          </Link>
        )}
      />

      <div className="cols">
        <div className="col">
          {isOpen ? (
            <HeroCard
              cycleId={cycle.id}
              shareCents={dues.find(d => d.housemateId === meId)?.amountDueCents ?? null}
              totalCents={cycleTotalCents(billRows)}
              billCount={billRows.length}
              confirmedCount={billRows.filter(r => r.bill.status === 'confirmed').length}
            />
          ) : (
            <StartCycleCard />
          )}
          {lastClosed && (
            <ToCollectCard
              cycleId={lastClosed.id}
              cycleName={cycleName(lastClosed.label)}
              payments={lastPayments}
              housemates={housemates}
              meId={meId}
            />
          )}
          {isOpen && (
            <>
              <QuickActions
                settleHref={lastClosed && lastPayments.some(p => !p.paid) ? `/cycles/${lastClosed.id}` : '/cycles'}
              />
              <BillsCard cycleId={cycle.id} rows={billRows} housemates={housemates} />
            </>
          )}
        </div>

        <div className="side">
          <HousematesCard
            caption={`${shortName} ${isOpen || data.estimated ? 'estimate' : 'dues'}`}
            month={month}
            housemates={housemates}
            dues={dues}
            absences={absenceRows.map(r => r.absence)}
            meId={meId}
          />
          <SpendingCard caption={isOpen ? undefined : name} rows={billRows} />
        </div>
      </div>

      <UtilityTrends data={trends} />
    </>
  )
}

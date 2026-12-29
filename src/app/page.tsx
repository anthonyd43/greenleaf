import { UtilityTrends } from '@/components/charts/utility-trends'
import { AttentionCard, type AttentionItem } from '@/components/overview/attention-card'
import { BillsCard } from '@/components/overview/bills-card'
import { HeroCard } from '@/components/overview/hero-card'
import { billsMissingUsage, joinNames } from '@/components/cycles/facts'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { DaysLeft } from '@/components/ui/days-left'
import { PageHeader } from '@/components/ui/page-header'
import { summarizePayments } from '@/lib/collection'
import { cycleName, cycleShortName, labelToMonth } from '@/lib/cycle-month'
import { cycleTotalCents } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import {
  getCycleBreakdown, getOpenCycle, getUtilityTrends, listAbsences, listAllHousemates, listCycles, listHousemates,
  listPayments, listUtilities,
} from '@/lib/queries'
import { CYCLE_STATUS, paymentState } from '@/lib/status'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

type Cycle = Awaited<ReturnType<typeof listCycles>>[number]
type Mate = Awaited<ReturnType<typeof listHousemates>>[number]

/** One item per finalized cycle that still has money to collect, newest first. */
async function uncollected(cycles: Cycle[]): Promise<AttentionItem[]> {
  const settling = cycles.filter(c => c.status === 'finalized' || c.status === 'requested')
  if (settling.length === 0) return []
  // Past cycles can name people who have since left.
  const everyone = await listAllHousemates()
  const items = await Promise.all(settling.map(async cycle => {
    const rows = await listPayments(cycle.id)
    const summary = summarizePayments(rows)
    if (summary.paidCount === summary.count) return null
    const requested = rows
      .filter(r => paymentState(r) === 'requested')
      .flatMap(r => everyone.find(h => h.id === r.housemateId)?.name.split(' ')[0] ?? [])
    const detail = [
      `${summary.paidCount} of ${summary.count} paid`,
      requested.length > 0 && `${joinNames(requested)} requested`,
      summary.unpaidCount > 0 && `${summary.unpaidCount} unpaid`,
    ].filter(Boolean).join(' · ')
    const name = cycleShortName(cycle.label)
    return {
      kind: 'money' as const,
      title: `${name} has ${formatCents(summary.dueCents - summary.paidCents)} uncollected`,
      detail,
      href: `/cycles/${cycle.id}`,
      action: 'Settle up',
      actionLabel: `Settle up ${name}`,
    }
  }))
  return items.filter(item => item != null)
}

function readiness(cycle: Cycle, billRows: Parameters<typeof billsMissingUsage>[0]): AttentionItem {
  const name = cycleShortName(cycle.label)
  const month = labelToMonth(cycle.label)
  const confirmed = billRows.filter(r => r.bill.status === 'confirmed').length
  const drafts = billRows.length - confirmed
  const missing = billsMissingUsage(billRows).length
  const href = `/cycles/${cycle.id}`
  const review = { href, action: 'Review', actionLabel: `Review ${name}` }

  if (billRows.length === 0) {
    return {
      kind: 'blocked', title: `${name} has no bills yet`, detail: 'Log each one as it arrives',
      href: '/bills?add=1', action: 'Add', actionLabel: `Add a bill to ${name}`,
    }
  }
  const problems = [
    drafts > 0 && `${drafts} ${drafts === 1 ? 'draft' : 'drafts'} to confirm`,
    missing > 0 && `${missing} without a usage period`,
  ].filter(Boolean)
  if (problems.length > 0 || confirmed === 0) {
    return { ...review, kind: 'blocked', title: `${name} isn’t ready to finalize`, detail: problems.join(' · ') }
  }
  return {
    ...review,
    kind: 'ready',
    title: `${name} is ready to finalize`,
    detail: (
      <>
        All {confirmed} {confirmed === 1 ? 'bill' : 'bills'} confirmed
        {month && <DaysLeft month={month} />}
      </>
    ),
  }
}

function missingVenmo(mates: Mate[], meId: number | undefined): AttentionItem[] {
  return mates
    .filter(m => !m.venmoUsername && m.id !== meId)
    .map(m => {
      const first = m.name.split(' ')[0]
      return {
        kind: 'venmo' as const,
        title: `${first} has no Venmo username`,
        detail: `Requests can’t be sent to ${first} until one is added`,
        href: '/settings',
        action: 'Add',
        actionLabel: `Add a Venmo username for ${first}`,
      }
    })
}

export default async function Overview() {
  const [viewer, cycles, open, trends, absenceRows, utilities, mates] = await Promise.all([
    getViewer(), listCycles(), getOpenCycle(), getUtilityTrends(), listAbsences(), listUtilities(), listHousemates(),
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
  const owed = await uncollected(cycles)

  const items = [
    ...owed,
    ...(isOpen ? [readiness(cycle, billRows)] : []),
    ...missingVenmo(mates, meId),
  ]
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

      <div className="grid gap-6 max-desk:gap-[18px] wide:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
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
        {/* With no open cycle, starting one is the primary action instead. */}
        <AttentionCard items={items} lead={isOpen && (owed.length > 0 || items[0]?.kind === 'ready')} />
      </div>

      <div className="grid items-start gap-6 max-desk:gap-[18px] wide:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <BillsCard cycleId={cycle.id} rows={billRows} housemates={housemates} />
        <UtilityTrends data={trends} personal={utilities.filter(u => u.ownerId != null).map(u => u.name)} />
      </div>
    </div>
  )
}

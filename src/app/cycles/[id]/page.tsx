import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Lock, TriangleAlert } from 'lucide-react'
import { reopenCycle } from '@/lib/actions/cycle'
import { summarizePayments } from '@/lib/collection'
import { cycleName, cycleShortName, labelToMonth } from '@/lib/cycle-month'
import { cycleTotalCents } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import { householdChangedSince } from '@/lib/household'
import { getCycleBreakdown, listHousemates } from '@/lib/queries'
import { CYCLE_STATUS } from '@/lib/status'
import { venmoRequestLink } from '@/lib/venmo'
import { getViewer } from '@/lib/viewer'
import { ConfirmButton } from '@/components/confirm-button'
import { billsMissingUsage, joinNames } from '@/components/cycles/facts'
import { FinalizeChecklist } from '@/components/cycles/finalize-checklist'
import { SettleRow } from '@/components/cycles/settle-row'
import { Splits } from '@/components/cycles/splits'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Crumbs } from '@/components/ui/crumbs'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { PageHeader } from '@/components/ui/page-header'
import { TimeLeft } from '@/components/cycles/time-left'

export const dynamic = 'force-dynamic'

export default async function CyclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cycleId = Number(id)
  if (!Number.isFinite(cycleId)) notFound()
  const [data, viewer, current] = await Promise.all([getCycleBreakdown(cycleId), getViewer(), listHousemates()])
  if (!data) notFound()
  const { cycle, billRows, housemates, dues, payments, estimated } = data
  const householdChanged = data.frozen && householdChangedSince(housemates.map(h => h.id), current.map(h => h.id))
  const meId = viewer?.housemate?.id
  const isOpen = cycle.status === 'open'
  const confirmed = billRows.filter(r => r.bill.status === 'confirmed').length
  const myDue = dues.find(d => d.housemateId === meId)?.amountDueCents
  const collection = payments.length > 0 ? summarizePayments(payments) : null
  const note = `Greenleaf utilities — ${cycle.label} (cycle ${cycle.cycleNumber})`

  const name = cycleName(cycle.label)
  const month = labelToMonth(cycle.label)
  const settling = !isOpen && !estimated && payments.length > 0
  // One primary action: the first request still waiting for money, or else the first one to send.
  const owing = payments.filter(p => !p.paid)
  const lead =
    owing.find(p => p.venmoRequested) ??
    owing.find(p => p.housemateId !== meId && housemates.find(h => h.id === p.housemateId)?.venmoUsername)

  const splitsTable = (
    <Splits data={data} meId={meId} note={isOpen ? 'Live estimate' : estimated ? 'Estimate' : 'Frozen'} />
  )

  return (
    <div className={isOpen ? 'page' : 'page narrow'}>
      <PageHeader
        crumb={<Crumbs trail={[{ href: '/cycles', label: 'Cycles' }]} current={name} />}
        title={name}
        badge={<Badge variant={CYCLE_STATUS[cycle.status].badge}>{CYCLE_STATUS[cycle.status].label}</Badge>}
        sub={`Cycle #${cycle.cycleNumber} · ${
          isOpen
            ? 'live estimate · recalculates as bills and absences change'
            : estimated
              ? 'estimated from imported data'
              : 'amounts frozen'
        }`}
        action={<CycleStepper status={cycle.status} />}
      />

      {estimated && (
        <Card>
          <p className="c-2">Imported cycle — dues are estimated from sheet data and current absences.</p>
        </Card>
      )}

      {settling && collection ? (
        <Card flush role="region" aria-label="Settle up" className="@container">
          <div className="flex flex-col gap-3 p-6 max-desk:p-4">
            <div className="between flex-wrap items-end">
              <div>
                <h2 className="t-over">Collected</h2>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="t-hero text-[32px] leading-[38px]">{formatCents(collection.paidCents)}</span>
                  <span className="c-2 num">of {formatCents(collection.dueCents)}</span>
                </div>
              </div>
              <dl className="flex flex-wrap gap-6 text-right max-desk:gap-4">
                <Figure label="Outstanding" className={collection.dueCents > collection.paidCents ? 'c-warn' : ''}>
                  {formatCents(collection.dueCents - collection.paidCents)}
                </Figure>
                {myDue != null && <Figure label="Your share">{formatCents(myDue)}</Figure>}
                <Figure label="Household total">{formatCents(cycleTotalCents(billRows))}</Figure>
              </dl>
            </div>
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${collection.dueCents ? (collection.paidCents / collection.dueCents) * 100 : 0}%` }} />
            </div>
            <p className="t-cap c-3">
              {collection.paidCount} of {collection.count} housemates paid · requests open Venmo with the amount and note
              filled in
            </p>
          </div>
          <div className="th hidden @[640px]:flex" aria-hidden="true">
            <span className="flex-1">Housemate</span>
            <span className="w-24">Status</span>
            <span className="w-20 text-right">Due</span>
            <span className="w-52 text-right">Action</span>
          </div>
          <div className="rows border-t border-line">
            {payments.map(p => {
              const mate = housemates.find(h => h.id === p.housemateId)
              if (!mate) return null
              return (
                <SettleRow
                  key={p.id}
                  paymentId={p.id}
                  name={mate.name}
                  me={mate.id === meId}
                  lead={p.id === lead?.id}
                  amountDueCents={p.amountDueCents}
                  paid={p.paid}
                  venmoRequested={p.venmoRequested}
                  venmoUsername={mate.venmoUsername}
                  venmoHref={
                    mate.venmoUsername ? venmoRequestLink(mate.venmoUsername, p.amountDueCents, note) : null
                  }
                />
              )
            })}
          </div>
        </Card>
      ) : (
        <Card flush className="kpis max-desk:grid max-desk:grid-cols-2">
          <dl className="contents">
            <Stat label="Household total">{formatCents(cycleTotalCents(billRows))}</Stat>
            {myDue != null && <Stat label="Your share" className="c-accent">{formatCents(myDue)}</Stat>}
            <Stat label="Bills">
              {confirmed} <span className="c-2 text-xs font-medium tracking-normal">confirmed</span>
            </Stat>
            {isOpen && (
              <Stat label="Time left">
                <TimeLeft month={month} />
              </Stat>
            )}
          </dl>
        </Card>
      )}

      {isOpen ? (
        <div className="cols">
          <div className="col">{splitsTable}</div>
          <div className="side wide:!w-[300px]">
            <FinalizeChecklist data={data} />
          </div>
        </div>
      ) : (
        splitsTable
      )}

      {!isOpen && (
        <Card role="region" aria-label="Reopen cycle" className="flex items-center gap-3 px-5 py-3 max-desk:flex-wrap max-desk:items-start max-desk:p-4">
          {householdChanged ? (
            <>
              <Lock className="ic c-3" />
              <p className="c-2 min-w-0 flex-1">
                {name} was split between {joinNames(housemates.map(h => h.name.split(' ')[0]))}. The
                household has changed since, so it can’t be reopened: its shares would be recalculated for today’s
                housemates.
              </p>
            </>
          ) : (
            <>
              <TriangleAlert className="ic c-3" />
              <div className="min-w-0 flex-1">
                <h2 className="font-medium">Reopen this cycle</h2>
                <p className="t-cap c-2">
                  Clears paid and requested marks and recalculates every split.
                  {billsMissingUsage(billRows).length > 0 &&
                    ' Some bills have no usage period and will need one before it can be finalized again.'}
                </p>
              </div>
              <div className="flex justify-end max-desk:w-full">
                <ConfirmButton
                  action={reopenCycle}
                  fields={{ cycleId: cycle.id }}
                  message={`Reopen ${name}?`}
                  confirmLabel="Yes, reopen"
                  cancelLabel="Keep it"
                  triggerClassName="btn danger sm max-desk:w-full"
                >
                  Reopen {cycleShortName(cycle.label)}
                </ConfirmButton>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  )
}

function Figure({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="t-cap c-3">{label}</dt>
      <dd className={`money lg ${className}`}>{children}</dd>
    </div>
  )
}

function Stat({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className="kpi">
      <dt className="t-cap c-3">{label}</dt>
      <dd className={`money lg ${className}`}>{children}</dd>
    </div>
  )
}

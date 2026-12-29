import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Lock, TriangleAlert } from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import { reopenCycle } from '@/lib/actions/cycle'
import { summarizePayments } from '@/lib/collection'
import { cycleName, cycleShortName } from '@/lib/cycle-month'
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
import { CycleStepper } from '@/components/ui/cycle-stepper'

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

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-5 max-rail:gap-4">
      <div>
        <Link href="/cycles" className="link max-rail:min-h-10">
          <ArrowLeft className="ic s14" />
          All cycles
        </Link>
      </div>

      <div className="page-h">
        <div>
          <div className="hstack wrap">
            <h1 className="t-title">{cycleName(cycle.label)}</h1>
            <Badge variant={CYCLE_STATUS[cycle.status].badge}>{CYCLE_STATUS[cycle.status].label}</Badge>
          </div>
          <p className="sub">
            Cycle #{cycle.cycleNumber} ·{' '}
            {isOpen
              ? 'live estimate · recalculates as bills and absences change'
              : estimated
                ? 'estimated from imported data'
                : 'amounts frozen'}
          </p>
        </div>
      </div>

      <div className="glass px-5 py-4 max-rail:px-4 max-rail:py-3.5">
        <CycleStepper status={cycle.status} />
      </div>

      <div className="grid-3 max-rail:grid-cols-2">
        <Stat label="Household total" className={collection ? undefined : 'max-rail:col-span-2'}>
          {formatCents(cycleTotalCents(billRows))}
        </Stat>
        {collection && (
          <Stat label="Collected" className="max-rail:order-1 max-rail:col-span-2">
            {formatCents(collection.paidCents)}{' '}
            <span className="c-2 text-sm font-medium tracking-normal">of {formatCents(collection.dueCents)}</span>
          </Stat>
        )}
        {myDue != null && <Stat label="Your share">{formatCents(myDue)}</Stat>}
        {!collection && (
          <Stat label="Bills">
            {confirmed} <span className="c-2 text-sm font-medium tracking-normal">confirmed</span>
          </Stat>
        )}
      </div>

      {!isOpen && !estimated && payments.length > 0 && (
        <section className="glass card flush" aria-label="Settle up">
          <div className="card-h">
            <div>
              <h2 className="t-card">Settle up</h2>
              <p className="t-cap c-2 mt-0.5">Requests open Venmo with the amount and note filled in</p>
            </div>
          </div>
          <div className="rows border-t border-border-subtle">
            {payments.map(p => {
              const mate = housemates.find(h => h.id === p.housemateId)
              if (!mate) return null
              return (
                <SettleRow
                  key={p.id}
                  paymentId={p.id}
                  name={mate.name}
                  me={mate.id === meId}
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
        </section>
      )}

      {estimated && (
        <div className="glass card">
          <p className="t-sm c-2">Imported cycle — dues are estimated from sheet data and current absences.</p>
        </div>
      )}

      <Splits data={data} meId={meId} note={isOpen ? 'Live estimate' : estimated ? 'Estimate' : 'Frozen'} />

      {isOpen && <FinalizeChecklist data={data} />}

      {!isOpen && (
        <section
          className="well flex items-center gap-3 px-5 py-3.5 max-rail:flex-wrap max-rail:items-start max-rail:p-4"
          aria-label="Reopen cycle"
        >
          {householdChanged ? (
            <>
              <Lock className="ic c-3" />
              <p className="t-sm c-2 min-w-0 flex-1">
                {cycleName(cycle.label)} was split between {joinNames(housemates.map(h => h.name.split(' ')[0]))}. The
                household has changed since, so it can’t be reopened: its shares would be recalculated for today’s
                housemates.
              </p>
            </>
          ) : (
            <>
              <TriangleAlert className="ic text-status-danger" />
              <p className="t-sm c-2 min-w-0 flex-1">
                Reopening clears paid and requested marks and recalculates every split.
                {billsMissingUsage(billRows).length > 0 &&
                  ' Some bills have no usage period and will need one before it can be finalized again.'}
              </p>
              <div className="flex justify-end max-rail:w-full">
                <ConfirmButton
                  action={reopenCycle}
                  fields={{ cycleId: cycle.id }}
                  message={`Reopen ${cycleName(cycle.label)}?`}
                  confirmLabel="Yes, reopen"
                  cancelLabel="Keep it"
                  triggerClassName="btn danger sm max-rail:w-full"
                >
                  Reopen {cycleShortName(cycle.label)}
                </ConfirmButton>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}

function Stat({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={twMerge('glass min-w-0 px-5 py-4 max-rail:px-4 max-rail:py-3.5', className)}>
      <div className="t-cap c-2">{label}</div>
      <div className="money lg mt-1">{children}</div>
    </div>
  )
}

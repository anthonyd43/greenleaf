import { Check } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardHeader } from '@/components/ui/card'
import { SubmitButton } from '@/components/ui/submit-button'
import { chargingHosts } from '@/components/cycles/facts'
import { confirmBill } from '@/lib/actions/bills'
import { isPersonalUtility } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import type { getCycleBreakdown } from '@/lib/queries'
import { inclusiveDays } from '@/lib/split/engine'

type Breakdown = NonNullable<Awaited<ReturnType<typeof getCycleBreakdown>>>

export function SplitPanel({
  data: { cycle, billRows, housemates, splits, estimated },
  billId,
  cycleName,
  viewerId,
}: {
  data: Breakdown
  billId: number
  cycleName: string
  viewerId?: number
}) {
  const row = billRows.find(r => r.bill.id === billId)
  if (!row) return null
  const { bill, utility } = row
  const panel = (body: React.ReactNode) => (
    <Card role="region" aria-label="How this bill splits">
      <CardHeader
        title="How this bill splits"
        aside={<span className="t-cap c-3">{cycle.status === 'open' ? 'Live estimate' : estimated ? 'Estimate' : 'Frozen'}</span>}
      />
      <div className="flex flex-col gap-3.5">{body}</div>
    </Card>
  )

  if (bill.status === 'draft') {
    return panel(
      <>
        <p className="c-2">This bill is a draft, so it is not split or counted yet.</p>
        {cycle.status === 'open' && (
          <form action={confirmBill}>
            <input type="hidden" name="id" value={bill.id} />
            <SubmitButton className="btn full" pendingLabel="Confirming…">
              <Check className="ic s14" />
              Confirm bill
            </SubmitButton>
          </form>
        )}
      </>,
    )
  }

  const personal = isPersonalUtility(utility)
  const own = splits.filter(s => s.billId === billId && (!personal || s.housemateId === utility.ownerId))
  const sharesTotal = own.reduce((a, s) => a + s.amountCents, 0)

  const hosts = chargingHosts(billRows)
  const charges = billRows.filter(r => hosts.get(r.bill.id) === billId).reverse()
  const shared = bill.amountCents - charges.reduce((a, r) => a + r.bill.amountCents, 0)

  const periodDays =
    bill.usageStart && bill.usageEnd ? inclusiveDays(bill.usageStart, bill.usageEnd) : null
  const usageBased = (bill.splitOverride ?? utility.splitMethod) === 'person_day'
  const missingPeriod = !personal && usageBased && periodDays == null && !estimated

  return panel(
    <>
      {charges.length > 0 && (
        <div className="well num px-3.5 py-3">
          <div className="t-cap c-3">Charging comes out first</div>
          <div className="c-2">
            {formatCents(bill.amountCents)}
            {charges.map(r => ` − ${formatCents(r.bill.amountCents)}`)} ={' '}
            <span className="text-tx font-semibold">{formatCents(shared)} shared</span>
          </div>
        </div>
      )}
      {missingPeriod && (
        <p className="c-warn">
          No usage period, so this is split evenly for now. Set one before finalizing.
        </p>
      )}

      {own.map(s => {
        const mate = housemates.find(h => h.id === s.housemateId)
        if (!mate) return null
        const me = mate.id === viewerId
        const days =
          s.daysPresent == null
            ? personal ? 'Owes all of it' : 'Equal share'
            : periodDays == null ? `${s.daysPresent} days home` : `${s.daysPresent} of ${periodDays} days home`
        return (
          <div key={s.housemateId} className="hstack">
            <Avatar name={mate.name} me={me} size={28} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="between">
                <span className="truncate font-medium">{mate.name.split(' ')[0]}{me && ' (you)'}</span>
                <span className="money">{formatCents(s.amountCents)}</span>
              </div>
              {s.daysPresent != null && periodDays != null && (
                <span className={me ? 'bar' : 'bar mu'} aria-hidden="true">
                  <i style={{ width: `${Math.min(100, (s.daysPresent / periodDays) * 100)}%` }} />
                </span>
              )}
              <span className="t-cap c-3 num">{days}</span>
            </div>
          </div>
        )
      })}

      <div className="between border-t border-line pt-3.5">
        <span className="t-strong">{personal ? 'Personal, not in the total' : 'Shared'}</span>
        <span className="money">{formatCents(shared)}</span>
      </div>
      <p className="t-cap c-3">
        {sharesTotal > shared && `Shares are rounded up to the cent, so they add to ${formatCents(sharesTotal)}. `}
        {cycle.status === 'open'
          ? 'Based on the saved bill. Save changes to update.'
          : estimated
            ? 'Estimated from imported data and current absences.'
            : `Final split for ${cycleName}.`}
      </p>
    </>,
  )
}

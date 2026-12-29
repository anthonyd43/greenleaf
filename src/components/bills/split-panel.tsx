import { Check } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardHeader } from '@/components/ui/card'
import { confirmBill } from '@/lib/actions/bills'
import { isPersonalUtility } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import type { getCycleBreakdown } from '@/lib/queries'
import { inclusiveDays } from '@/lib/split/engine'

type Breakdown = NonNullable<Awaited<ReturnType<typeof getCycleBreakdown>>>

/** Explains one bill's share of the cycle's splits, as the app already computed them. */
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
      <CardHeader title="How this bill splits" />
      <div className="flex flex-col gap-3.5">{body}</div>
    </Card>
  )

  if (bill.status === 'draft') {
    return panel(
      <>
        <p className="t-sm c-2">This bill is a draft, so it is not split or counted yet.</p>
        {cycle.status === 'open' && (
          <form action={confirmBill}>
            <input type="hidden" name="id" value={bill.id} />
            <button className="btn glassy block max-rail:min-h-10">
              <Check className="ic s16" />
              Confirm bill
            </button>
          </form>
        )}
      </>,
    )
  }

  const personal = isPersonalUtility(utility)
  const own = splits.filter(s => s.billId === billId && (!personal || s.housemateId === utility.ownerId))
  const sharesTotal = own.reduce((a, s) => a + s.amountCents, 0)

  // Personal charging is metered inside another utility's bill and taken out before that bill is
  // split. Only one bill of the utility carries it, and that one's shares come to less than it.
  const charges = billRows.filter(
    r => r.bill.status === 'confirmed' && r.utility.ownerId != null && r.utility.deductFromUtilityId === bill.utilityId,
  ).reverse()
  const deducted = !personal && charges.length > 0 && sharesTotal < bill.amountCents
  const shared = deducted
    ? bill.amountCents - charges.reduce((a, r) => a + r.bill.amountCents, 0)
    : bill.amountCents

  const periodDays =
    bill.usageStart && bill.usageEnd ? inclusiveDays(bill.usageStart, bill.usageEnd) : null
  const usageBased = (bill.splitOverride ?? utility.splitMethod) === 'person_day'
  const missingPeriod = !personal && usageBased && periodDays == null && !estimated

  return panel(
    <>
      {deducted && (
        <div className="well t-sm num rounded-(--radius-md) px-3.5 py-2.5">
          <div className="c-2">Charging comes out first:</div>
          <div>
            {formatCents(bill.amountCents)}
            {charges.map(r => ` − ${formatCents(r.bill.amountCents)}`)} = {formatCents(shared)} shared
          </div>
        </div>
      )}
      {missingPeriod && (
        <p className="t-sm text-status-unpaid">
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
            : periodDays == null ? `${s.daysPresent} days home` : `${s.daysPresent} of ${periodDays} days`
        return (
          <div key={s.housemateId} className="hstack">
            <Avatar name={mate.name} me={me} />
            <div className="min-w-0 flex-1">
              <div className="t-strong truncate">{mate.name.split(' ')[0]}{me && ' (you)'}</div>
              <div className="t-cap c-2 num">{days}</div>
            </div>
            <span className="money">{formatCents(s.amountCents)}</span>
          </div>
        )
      })}

      <div className="between border-t border-border-subtle pt-3.5">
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

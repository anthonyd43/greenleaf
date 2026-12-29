import { Card } from '@/components/ui/card'
import { formatDayWithYear, formatRange } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import type { getBill } from '@/lib/queries'

/** A bill in a cycle that is no longer open: every field as text, nothing to change. */
export function BillSummary({ row: { bill, utility } }: { row: NonNullable<Awaited<ReturnType<typeof getBill>>> }) {
  const period = bill.usageStart ? formatRange(bill.usageStart, bill.usageEnd) : null
  const method = (bill.splitOverride ?? utility.splitMethod) === 'even' ? 'Evenly' : 'By days home'

  const fields = [
    { label: 'Utility', value: utility.name },
    { label: 'Amount', value: formatCents(bill.amountCents) },
    { label: 'Paid on', value: bill.paymentDate ? formatDayWithYear(bill.paymentDate) : 'No date' },
    { label: 'Usage period', value: period ?? bill.usagePeriodText ?? 'None' },
    ...(period && bill.usagePeriodText
      ? [{ label: 'Usage period as written on the bill', value: bill.usagePeriodText }]
      : []),
    { label: 'Split', value: utility.ownerId != null ? 'Personal' : method },
    { label: 'Note', value: bill.notes ?? 'No note' },
  ]

  return (
    <Card role="region" aria-label="Bill details, read only">
      <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
        {fields.map(f => (
          <div key={f.label} className="field last:col-span-2">
            <dt className="t-cap c-2">{f.label}</dt>
            <dd className="num break-words">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

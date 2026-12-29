import Link from 'next/link'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { confirmBill, deleteBill } from '@/lib/actions/bills'
import { Badge } from '@/components/ui/badge'
import { ConfirmButton } from '@/components/confirm-button'
import { IconSquare } from '@/components/ui/icon-square'
import { isPersonalUtility } from '@/lib/cycle-total'
import { formatDay, formatRange } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import type { listBills } from '@/lib/queries'

type BillRowData = Awaited<ReturnType<typeof listBills>>[number]

/** What the bill covers, who owes it if it is personal, and when it was paid. */
function describe({ bill, utility }: BillRowData, ownerName: string | undefined): string {
  const draft = bill.status === 'draft' ? 'Draft' : null
  if (isPersonalUtility(utility)) {
    return [draft, ownerName && `Billed to ${ownerName}`, 'not in the total'].filter(Boolean).join(' · ')
  }
  const even = (bill.splitOverride ?? utility.splitMethod) === 'even'
  const period = bill.usageStart ? formatRange(bill.usageStart, bill.usageEnd) : bill.usagePeriodText
  return [
    draft,
    even ? 'Split evenly' : (period ?? 'No usage period'),
    bill.paymentDate && `paid ${formatDay(bill.paymentDate)}`,
  ].filter(Boolean).join(' · ')
}

export function BillRow({ row, ownerName }: { row: BillRowData; ownerName?: string }) {
  const { bill, utility } = row
  const amount = formatCents(bill.amountCents)

  return (
    <div className="row hover min-h-16">
      <Link
        href={`/bills/${bill.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 max-rail:grid max-rail:grid-cols-[auto_minmax(0,1fr)_auto] max-rail:gap-y-0.5"
      >
        <span className="max-rail:row-span-2">
          <IconSquare name={utility.name} />
        </span>
        <span className="grow max-rail:contents">
          <span className="title block max-rail:col-start-2 max-rail:row-start-1 max-rail:self-end">{utility.name}</span>
          <span className="meta block max-rail:col-span-2 max-rail:col-start-2 max-rail:row-start-2 max-rail:self-start">
            {describe(row, ownerName)}
          </span>
        </span>
        {bill.status === 'draft' ? (
          <Badge variant="draft" className="only-d">Draft</Badge>
        ) : (
          isPersonalUtility(utility) && <Badge variant="personal" className="only-d">Personal</Badge>
        )}
        <span className="money max-rail:col-start-3 max-rail:row-start-1 max-rail:self-end">{amount}</span>
      </Link>
      <span className="-mr-2 flex items-center gap-1 max-rail:-mr-3 max-rail:gap-0">
        {bill.status === 'draft' && (
          <form action={confirmBill}>
            <input type="hidden" name="id" value={bill.id} />
            <button className="btn glassy sm max-rail:size-10 max-rail:p-0" aria-label={`Confirm ${utility.name}`}>
              <Check className="ic s14" />
              <span className="max-rail:hidden">Confirm</span>
            </button>
          </form>
        )}
        <Link href={`/bills/${bill.id}`} className="icon-btn max-rail:size-10" aria-label={`Edit ${utility.name}`}>
          <Pencil className="ic s16" />
        </Link>
        <ConfirmButton
          action={deleteBill}
          fields={{ id: bill.id }}
          message={<>Delete {utility.name} · <span className="num">{amount}</span>?</>}
          confirmLabel="Delete"
          triggerClassName="icon-btn danger max-rail:size-10"
          triggerLabel={`Delete ${utility.name}`}
        >
          <Trash2 className="ic s16" />
        </ConfirmButton>
      </span>
    </div>
  )
}

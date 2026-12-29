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

function describe({ bill, utility }: BillRowData, ownerName: string | undefined) {
  const usage = bill.usageStart ? formatRange(bill.usageStart, bill.usageEnd) : (bill.usagePeriodText ?? '—')
  const paid = bill.paymentDate ? formatDay(bill.paymentDate) : '—'
  const personal = isPersonalUtility(utility)
  const split = personal
    ? `Billed to ${ownerName ?? 'its owner'}`
    : (bill.splitOverride ?? utility.splitMethod) === 'even'
      ? 'Split evenly'
      : 'By days home'
  // The one line a narrow list has room for.
  const summary = [
    personal ? split : split === 'Split evenly' ? split : usage === '—' ? 'No usage period' : usage,
    bill.paymentDate && `paid ${paid}`,
    personal && 'not in the total',
  ].filter(Boolean).join(' · ')
  return { usage, paid, split, summary }
}

export function BillRow({ row, ownerName }: { row: BillRowData; ownerName?: string }) {
  const { bill, utility } = row
  const amount = formatCents(bill.amountCents)
  const draft = bill.status === 'draft'
  const { usage, paid, split, summary } = describe(row, ownerName)

  return (
    <div className="row hover">
      <Link href={`/bills/${bill.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <IconSquare name={utility.name} />
        <span className="grow">
          <span className="flex min-w-0 items-center gap-2">
            <span className="title">{utility.name}</span>
            {draft && <Badge variant="draft">Draft</Badge>}
          </span>
          <span className="meta block !whitespace-normal @[660px]:hidden">{summary}</span>
        </span>
        <span className="c-2 num hidden w-[104px] truncate @[660px]:block">{usage}</span>
        <span className="c-2 num hidden w-14 @[660px]:block">{paid}</span>
        <span className="c-2 hidden w-[104px] truncate @[660px]:block">{split}</span>
        <span className="money w-[84px] text-right max-desk:w-auto">{amount}</span>
      </Link>
      <span className={`flex min-w-[60px] flex-none max-desk:min-w-10 items-center justify-end gap-1 max-desk:-mr-2 max-desk:gap-0 ${draft ? '' : 'quiet'}`}>
        {draft && (
          <form action={confirmBill}>
            <input type="hidden" name="id" value={bill.id} />
            <button className="btn sm max-desk:size-10 max-desk:p-0" aria-label={`Confirm ${utility.name}`}>
              <Check className="ic s14" />
              <span className="max-desk:hidden">Confirm</span>
            </button>
          </form>
        )}
        <Link href={`/bills/${bill.id}`} className="icon-btn max-desk:hidden" aria-label={`Edit ${utility.name}`}>
          <Pencil className="ic s14" />
        </Link>
        <ConfirmButton
          action={deleteBill}
          fields={{ id: bill.id }}
          message={<>Delete {utility.name} · <span className="num">{amount}</span>?</>}
          confirmLabel="Delete"
          triggerClassName="icon-btn danger max-desk:h-10 max-desk:w-9"
          triggerLabel={`Delete ${utility.name}`}
        >
          <Trash2 className="ic s14" />
        </ConfirmButton>
      </span>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteBillAndLeave } from '@/components/bills/actions'
import { ConfirmButton } from '@/components/confirm-button'
import { Card } from '@/components/ui/card'
import { SubmitButton } from '@/components/ui/submit-button'
import { UsagePeriodInput } from '@/components/ui/usage-period-input'
import { updateBill } from '@/lib/actions/bills'
import { formatCents } from '@/lib/money'
import type { getBill, listUtilities } from '@/lib/queries'
import { rangeIsCalendarMonth } from '@/lib/usage-period'

const FORM_ID = 'edit-bill'

export function EditBillForm({
  row: { bill, utility },
  utilities,
}: {
  row: NonNullable<Awaited<ReturnType<typeof getBill>>>
  utilities: Awaited<ReturnType<typeof listUtilities>>
}) {
  const defaultMonth =
    bill.usageStart && bill.usageEnd
      ? (rangeIsCalendarMonth(bill.usageStart, bill.usageEnd) ?? undefined)
      : undefined
  const [, save, saving] = useActionState(async (_: null, formData: FormData) => {
    await updateBill(formData)
    return null
  }, null)

  return (
    <Card flush role="region" aria-label="Bill details">
      <form id={FORM_ID} action={save} className="flex flex-col gap-4 p-5 max-desk:p-4">
        <input type="hidden" name="id" value={bill.id} />
        <input type="hidden" name="cycleId" value={bill.cycleId} />

        <label className="field">
          <span className="label">Utility</span>
          <select name="utilityId" defaultValue={bill.utilityId} className="input" required>
            {utilities.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </label>

        <div className="grid-2">
          <label className="field">
            <span className="label">Amount</span>
            <span className="input amount">
              <span className="c-2">$</span>
              <input
                name="amount"
                defaultValue={(bill.amountCents / 100).toFixed(2)}
                inputMode="decimal"
                required
                className="w-full"
              />
            </span>
          </label>
          <label className="field">
            <span className="label">Paid on</span>
            <input name="paymentDate" type="date" defaultValue={bill.paymentDate ?? ''} className="input min-h-[54px]" />
          </label>
        </div>

        <UsagePeriodInput
          defaultMonth={defaultMonth}
          defaultStart={bill.usageStart ?? undefined}
          defaultEnd={bill.usageEnd ?? undefined}
        />

        <details open={Boolean(bill.usagePeriodText)}>
          <summary className="t-cap c-2 cursor-pointer max-desk:py-3">Usage period as written on the bill</summary>
          <input
            name="usagePeriodText"
            aria-label="Usage period text"
            defaultValue={bill.usagePeriodText ?? ''}
            placeholder="e.g. 11/28 - 12/27"
            className="input mt-1.5 w-full"
          />
        </details>

        <label className="field">
          <span className="label">Note (optional)</span>
          <input name="notes" defaultValue={bill.notes ?? ''} placeholder="e.g. includes late fee" className="input" />
        </label>

        <label className="t-sm c-2 flex cursor-pointer items-center gap-3 max-desk:min-h-10">
          <input
            type="checkbox"
            role="switch"
            name="splitOverride"
            value="even"
            defaultChecked={bill.splitOverride === 'even'}
            className="peer sr-only"
          />
          <span className="toggle peer-checked:justify-end peer-checked:bg-accent-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--accent)" />
          Split evenly, ignore absences
        </label>
      </form>

      <div className="row card-f max-desk:flex-col-reverse max-desk:items-stretch">
        <ConfirmButton
          action={deleteBillAndLeave}
          fields={{ id: bill.id }}
          message={<>Delete {utility.name} · <span className="num">{formatCents(bill.amountCents)}</span>?</>}
          confirmLabel="Delete"
          triggerClassName="btn danger"
        >
          <Trash2 className="ic s16" />
          Delete bill
        </ConfirmButton>
        <div className="hstack max-desk:flex-col-reverse max-desk:items-stretch">
          <Link href="/bills" className="btn glassy">Cancel</Link>
          <SubmitButton form={FORM_ID} className="btn primary" pendingLabel="Saving…" pending={saving}>
            Save changes
          </SubmitButton>
        </div>
      </div>
    </Card>
  )
}

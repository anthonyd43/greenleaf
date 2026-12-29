'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteBillAndLeave } from '@/components/bills/actions'
import { ConfirmButton } from '@/components/confirm-button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { SubmitButton } from '@/components/ui/submit-button'
import { UsagePeriodInput } from '@/components/ui/usage-period-input'
import { updateBill } from '@/lib/actions/bills'
import { cycleAbbreviation } from '@/lib/cycle-month'
import type { LastAmount } from '@/lib/last-bill'
import { formatCents } from '@/lib/money'
import type { getBill, listUtilities } from '@/lib/queries'
import { rangeIsCalendarMonth } from '@/lib/usage-period'

const FORM_ID = 'edit-bill'

/** The page for a bill that can still change: its header holds the form's actions. */
export function EditBillForm({
  row: { bill, utility },
  utilities,
  header,
  last,
  aside,
}: {
  row: NonNullable<Awaited<ReturnType<typeof getBill>>>
  utilities: Awaited<ReturnType<typeof listUtilities>>
  header: Omit<React.ComponentProps<typeof PageHeader>, 'action'>
  /** What this utility came to the last time before this cycle. */
  last: LastAmount | undefined
  aside: React.ReactNode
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
    <>
      <PageHeader
        {...header}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ConfirmButton
              action={deleteBillAndLeave}
              fields={{ id: bill.id }}
              message={<>Delete {utility.name} · <span className="num">{formatCents(bill.amountCents)}</span>?</>}
              confirmLabel="Delete"
              triggerClassName="btn ghost"
            >
              <Trash2 className="ic s14" />
              Delete bill
            </ConfirmButton>
            <Link href="/bills" className="btn">Cancel</Link>
            <SubmitButton form={FORM_ID} className="btn primary" pendingLabel="Saving…" pending={saving}>
              Save changes
            </SubmitButton>
          </div>
        }
      />

      <div className="cols">
        <div className="col">
          <Card role="region" aria-label="Bill details">
            <h2 className="t-card mb-3.5">Bill details</h2>
            <form id={FORM_ID} action={save} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={bill.id} />
              <input type="hidden" name="cycleId" value={bill.cycleId} />

              <div className="grid-2 stack-m">
                <label className="field">
                  <span className="label">Utility</span>
                  <select name="utilityId" defaultValue={bill.utilityId} className="input" required>
                    {utilities.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="label">Paid on</span>
                  <input name="paymentDate" type="date" defaultValue={bill.paymentDate ?? ''} className="input" />
                </label>
              </div>

              <div className="field">
                <label className="field">
                  <span className="label">Amount</span>
                  <span className="input amount">
                    <span className="c-3">$</span>
                    <input
                      name="amount"
                      defaultValue={(bill.amountCents / 100).toFixed(2)}
                      inputMode="decimal"
                      required
                      className="w-full"
                    />
                  </span>
                </label>
                {last && (
                  <span className="help num">
                    Last {utility.name} bill: {formatCents(last.amountCents)} · {cycleAbbreviation(last.cycleLabel)}
                  </span>
                )}
              </div>

              <UsagePeriodInput
                defaultMonth={defaultMonth}
                defaultStart={bill.usageStart ?? undefined}
                defaultEnd={bill.usageEnd ?? undefined}
              />

              <label className="field">
                <span className="label">Usage period as written on the bill (optional)</span>
                <input
                  name="usagePeriodText"
                  defaultValue={bill.usagePeriodText ?? ''}
                  placeholder="e.g. 11/28 - 12/27"
                  className="input w-full"
                />
              </label>

              <label className="field">
                <span className="label">Note (optional)</span>
                <input name="notes" defaultValue={bill.notes ?? ''} placeholder="e.g. includes late fee" className="input" />
              </label>

              <label className="c-2 flex cursor-pointer items-center gap-2.5 max-desk:min-h-10">
                <input
                  type="checkbox"
                  role="switch"
                  name="splitOverride"
                  value="even"
                  defaultChecked={bill.splitOverride === 'even'}
                  className="peer sr-only"
                />
                <span className="toggle peer-checked:justify-end peer-checked:after:bg-ac peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ac" />
                Split evenly, ignore absences
              </label>
            </form>
          </Card>
        </div>
        <div className="side">{aside}</div>
      </div>
    </>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { LoaderCircle, Plus, X } from 'lucide-react'
import { createBill } from '@/lib/actions/bills'
import { UtilityIcon } from '@/components/ui/utility-icon'
import { UsagePeriodInput } from '@/components/ui/usage-period-input'
import { cycleUsageDefaults, labelToMonth, monthToLabel } from '@/lib/cycle-month'
import type { LastAmount } from '@/lib/last-bill'
import { formatCents, parseAmountToCents } from '@/lib/money'

/** Matches the app's one breakpoint: below it the composer is a sheet, above it a side card. */
const PHONE = '(width < 841px)'

/** 'November 2026' → 'Nov 2026', so the last-amount hint fits its half of the phone sheet. */
function shortLabel(label: string): string {
  const month = labelToMonth(label)
  return month ? monthToLabel(month) : label
}

type ComposerProps = {
  cycle: { id: number; label: string }
  utilities: { id: number; name: string }[]
  /** What each utility came to the last time it was billed, keyed by utility id. */
  lastAmounts: Record<number, LastAmount>
}

/**
 * The bills list with its composer: always open beside the list on desktop, and a bottom
 * sheet behind an "Add bill" button on phone.
 */
export function AddBillForm({
  defaultOpen,
  children,
  ...composer
}: ComposerProps & {
  /** Opens the phone sheet on arrival (`?add=1`). */
  defaultOpen: boolean
  /** The list column. */
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const sheet = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = sheet.current
    if (!open || !dialog) return
    const phone = window.matchMedia(PHONE)
    // A modal dialog makes the rest of the page inert, so it must never be open while hidden.
    if (!phone.matches) return
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    const closeOnDesktop = () => !phone.matches && setOpen(false)
    phone.addEventListener('change', closeOnDesktop)
    return () => {
      phone.removeEventListener('change', closeOnDesktop)
      document.body.style.overflow = ''
      dialog.close()
    }
  }, [open])

  return (
    <>
      <button type="button" className="btn primary block only-m min-h-10" onClick={() => setOpen(true)}>
        <Plus className="ic s16" />
        Add bill
      </button>

      <div className="cols">
        <div className="col">{children}</div>
        <div className="side only-d w-[340px] xl:w-[400px]">
          <section className="glass accent card" aria-label="Add a bill">
            <div className="card-h">
              <h2 className="t-card">Add a bill</h2>
            </div>
            <Composer {...composer} />
          </section>
        </div>
      </div>

      {open && (
        <dialog
          ref={sheet}
          aria-label="Add a bill"
          // The close event arrives late, so ignore one left over from an effect that has since reopened.
          onClose={e => !e.currentTarget.open && setOpen(false)}
          onClick={e => e.target === e.currentTarget && setOpen(false)}
          className="glass raised sheet only-m fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-b-none border-b-0 p-0 text-ink backdrop:bg-(--glass-scrim) backdrop:backdrop-blur-[2px]"
        >
          {/* Covers the whole dialog, so a click that lands on the dialog itself is on the backdrop. */}
          <div className="px-5 pt-2.5 pb-4">
            <div className="grabber mb-1" />
            <div className="between mb-2">
              <h2 className="t-section">Add a bill</h2>
              <button type="button" className="icon-btn -mr-2.5 size-10" aria-label="Close" onClick={() => setOpen(false)}>
                <X className="ic s20" />
              </button>
            </div>
            <Composer {...composer} />
          </div>
        </dialog>
      )}
    </>
  )
}

function Composer({ cycle, utilities, lastAmounts }: ComposerProps) {
  const [utilityId, setUtilityId] = useState(utilities[0]?.id)
  const [even, setEven] = useState(false)
  const [resets, setResets] = useState(0)
  const [added, setAdded] = useState<string | null>(null)
  const usage = cycleUsageDefaults(cycle.label)
  const last = utilityId != null ? lastAmounts[utilityId] : undefined

  async function addBill(formData: FormData) {
    await createBill(formData)
    const name = utilities.find(u => u.id === utilityId)?.name
    setAdded(`Added ${name} · ${formatCents(parseAmountToCents(String(formData.get('amount'))))}`)
  }

  return (
    <form
      action={addBill}
      // A form reset blanks the month picker's select while its state keeps the value, so remount
      // it once the reset has run.
      onReset={() => setTimeout(() => setResets(n => n + 1))}
      className="flex flex-col gap-4 max-rail:gap-2.5"
    >
      <input type="hidden" name="cycleId" value={cycle.id} />
      <input type="hidden" name="utilityId" value={utilityId ?? ''} />
      {even && <input type="hidden" name="splitOverride" value="even" />}

      <div className="field">
        <span className="label">Which utility?</span>
        <div className="chips max-rail:gap-1.5" role="group" aria-label="Which utility?">
          {utilities.map(u => (
            <button
              key={u.id}
              type="button"
              aria-pressed={u.id === utilityId}
              onClick={() => setUtilityId(u.id)}
              className={`chip max-rail:min-h-10 max-rail:px-3 ${u.id === utilityId ? 'on' : ''}`}
            >
              <UtilityIcon name={u.name} size={14} />
              {u.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 max-rail:grid max-rail:grid-cols-2 max-rail:gap-3">
        <div className="field">
          <label className="field">
            <span className="label">Amount</span>
            <span className="input amount">
              <span className="c-2">$</span>
              <input name="amount" required placeholder="0.00" inputMode="decimal" className="w-full" />
            </span>
          </label>
          {last && (
            <span className="t-cap c-2 num">
              Last: {formatCents(last.amountCents)} · {shortLabel(last.cycleLabel)}
            </span>
          )}
        </div>
        <label className="field">
          <span className="label">Paid on</span>
          <input name="paymentDate" type="date" className="input max-rail:min-h-[54px]" />
        </label>
      </div>

      <UsagePeriodInput
        key={resets}
        defaultMonth={usage?.month}
        defaultStart={usage?.start}
        defaultEnd={usage?.end}
      />

      <label className="field">
        <span className="label">Note (optional)</span>
        <input name="notes" placeholder="e.g. includes late fee" className="input" />
      </label>

      <button
        type="button"
        role="switch"
        aria-checked={even}
        onClick={() => setEven(v => !v)}
        className="t-sm c-2 flex items-center gap-3 text-left max-rail:min-h-10"
      >
        <span className={`toggle ${even ? 'on' : ''}`} />
        Split evenly, ignore absences
      </button>

      <SubmitButton />
      <p role="status" className="t-cap c-2 num text-center empty:hidden">{added}</p>
    </form>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className="btn primary block" disabled={pending} aria-busy={pending}>
      {pending && <LoaderCircle className="ic s16 animate-spin" />}
      Add bill
    </button>
  )
}

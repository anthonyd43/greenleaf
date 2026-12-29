'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Plus, X } from 'lucide-react'
import { createBill } from '@/lib/actions/bills'
import { SubmitButton } from '@/components/ui/submit-button'
import { UtilityIcon } from '@/components/ui/utility-icon'
import { UsagePeriodInput } from '@/components/ui/usage-period-input'
import { cycleAbbreviation, cycleName, cycleUsageDefaults } from '@/lib/cycle-month'
import type { LastAmount } from '@/lib/last-bill'
import { formatCents, parseAmountToCents } from '@/lib/money'

const PHONE = '(width < 841px)'

function watchPhone(onChange: () => void) {
  const query = window.matchMedia(PHONE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useIsPhone(): boolean {
  return useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false)
}

type ComposerProps = {
  cycle: { id: number; label: string }
  utilities: { id: number; name: string }[]
  /** What each utility came to the last time it was billed, keyed by utility id. */
  lastAmounts: Record<number, LastAmount>
}

export function AddBillForm({
  defaultOpen,
  children,
  ...composer
}: ComposerProps & {
  defaultOpen: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  // A modal dialog makes the rest of the page inert, so the sheet must never be up on desktop.
  const sheetUp = useIsPhone() && open
  const sheet = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = sheet.current
    if (!sheetUp || !dialog) return
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      dialog.close()
    }
  }, [sheetUp])

  return (
    <>
      <button type="button" className="btn primary lg full only-m" onClick={() => setOpen(true)}>
        <Plus className="ic s14" />
        Add bill
      </button>

      <div className="cols">
        <div className="col">{children}</div>
        <div className="side only-d">
          <section className="card flush" aria-label="Add a bill">
            <div className="card-h">
              <h2 className="t-card">Add a bill</h2>
              <span className="t-cap c-3">to {cycleName(composer.cycle.label)}</span>
            </div>
            <div className="px-5 pt-1 pb-5">
              <Composer {...composer} />
            </div>
          </section>
        </div>
      </div>

      {sheetUp && (
        <dialog
          ref={sheet}
          aria-label="Add a bill"
          // The close event arrives late, so ignore one left over from an effect that has since reopened.
          onClose={e => !e.currentTarget.open && setOpen(false)}
          onClick={e => e.target === e.currentTarget && e.currentTarget.close()}
          className="only-m fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-bg p-0 text-tx backdrop:bg-black/40"
        >
          {/* Covers the whole dialog, so a click that lands on the dialog itself is on the backdrop. */}
          <div className="px-[18px] pt-2.5 pb-6">
            <div className="grabber mb-1" />
            <div className="between mb-2">
              <h2 className="t-section">Add a bill</h2>
              <button type="button" className="icon-btn -mr-2.5 size-10" aria-label="Close" onClick={() => sheet.current?.close()}>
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
  const [added, setAdded] = useState<string | null>(null)
  const usage = cycleUsageDefaults(cycle.label)
  const last = utilityId != null ? lastAmounts[utilityId] : undefined

  async function addBill(formData: FormData) {
    await createBill(formData)
    const name = utilities.find(u => u.id === utilityId)?.name
    setAdded(`Added ${name} · ${formatCents(parseAmountToCents(String(formData.get('amount'))))}`)
    // React resets the inputs after the action; these two are state, so put them back as well.
    setUtilityId(utilities[0]?.id)
    setEven(false)
  }

  return (
    <form action={addBill} className="flex flex-col gap-4 max-desk:gap-3">
      <input type="hidden" name="cycleId" value={cycle.id} />
      <input type="hidden" name="utilityId" value={utilityId ?? ''} />
      {even && <input type="hidden" name="splitOverride" value="even" />}

      <div className="field">
        <span className="label">Which utility?</span>
        <div className="picks max-desk:gap-2" role="group" aria-label="Which utility?">
          {utilities.map(u => (
            <button
              key={u.id}
              type="button"
              aria-pressed={u.id === utilityId}
              onClick={() => setUtilityId(u.id)}
              className={u.id === utilityId ? 'pick on' : 'pick'}
            >
              <UtilityIcon name={u.name} size={14} />
              {u.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field">
          <span className="label">Amount</span>
          <span className="input amount">
            <span className="c-3">$</span>
            <input name="amount" required placeholder="0.00" inputMode="decimal" className="w-full" />
          </span>
        </label>
        {last && (
          <span className="help num">
            Last: {formatCents(last.amountCents)} · {cycleAbbreviation(last.cycleLabel)}
          </span>
        )}
      </div>

      <div className="grid-2">
        <label className="field">
          <span className="label">Paid on</span>
          <input name="paymentDate" type="date" className="input w-full" />
        </label>
        <label className="field">
          <span className="label">Note (optional)</span>
          <input name="notes" placeholder="e.g. late fee" className="input w-full" />
        </label>
      </div>

      <UsagePeriodInput
        defaultMonth={usage?.month}
        defaultStart={usage?.start}
        defaultEnd={usage?.end}
      />

      <button
        type="button"
        role="switch"
        aria-checked={even}
        onClick={() => setEven(v => !v)}
        className="c-2 flex items-center gap-2.5 text-left max-desk:min-h-10"
      >
        <span className={even ? 'toggle on' : 'toggle'} />
        Split evenly, ignore absences
      </button>

      <SubmitButton className="btn primary lg full" pendingLabel="Adding…">Add bill</SubmitButton>
      <p role="status" className="t-cap c-2 num text-center empty:hidden">{added}</p>
    </form>
  )
}

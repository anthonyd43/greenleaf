import { MAX_INTERVAL_MONTHS } from '@/lib/fixed-bills'
import { formatCents } from '@/lib/money'

export type UtilityDefaults = {
  name: string
  fixedAmountCents: number | null
  intervalMonths: number
  portalUrl: string | null
}

const BLANK: UtilityDefaults = { name: '', fixedAmountCents: null, intervalMonths: 1, portalUrl: null }

export function cadence(months: number): string {
  return months === 1 ? 'every month' : `every ${months} months`
}

export function SplitSelect({ defaultValue = 'even' }: { defaultValue?: 'even' | 'person_day' }) {
  return (
    <label className="field">
      <span className="label">Split</span>
      {/* Keyed: the reset after a save would otherwise bring back the old choice. */}
      <select key={defaultValue} name="splitMethod" defaultValue={defaultValue} className="input w-full">
        <option value="even">Evenly</option>
        <option value="person_day">By days home</option>
      </select>
    </label>
  )
}

/**
 * The fields shared by editing and adding a utility. `split` is whatever sits between the name and
 * the amount; when it is two fields, `wideName` gives the name its own line so the grid stays even.
 */
export function UtilityFields({
  defaults = BLANK,
  split,
  help,
  wideName = false,
  autoFocus = false,
}: {
  defaults?: UtilityDefaults
  split: React.ReactNode
  help?: string
  wideName?: boolean
  autoFocus?: boolean
}) {
  const { name, fixedAmountCents, intervalMonths, portalUrl } = defaults
  return (
    <>
      <div className="grid-2 stack-m">
        <label className={wideName ? 'field col-span-full' : 'field'}>
          <span className="label">Name</span>
          <input name="name" defaultValue={name} className="input w-full" autoFocus={autoFocus} required />
        </label>
        {split}
        <label className="field">
          <span className="label">Fixed amount</span>
          <span className="input">
            <span className="c-3">$</span>
            <input
              name="fixedAmount"
              defaultValue={fixedAmountCents != null ? (fixedAmountCents / 100).toFixed(2) : ''}
              placeholder="varies"
              inputMode="decimal"
              className="num w-full bg-transparent"
            />
          </span>
        </label>
        <label className="field">
          <span className="label">Billed</span>
          <select key={intervalMonths} name="intervalMonths" defaultValue={intervalMonths} className="input w-full">
            {Array.from({ length: MAX_INTERVAL_MONTHS }, (_, i) => i + 1).map(n => (
              <option key={n} value={n}>
                {n === 1 ? 'Every month' : `Every ${n} months`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="help">
        {help ??
          (fixedAmountCents != null
            ? `${formatCents(fixedAmountCents)} is added when a cycle starts, ${cadence(intervalMonths)}.`
            : 'Leave the amount blank for a bill that changes each time; you enter those yourself.')}
      </p>
      <label className="field">
        <span className="label">Portal link</span>
        <input name="portalUrl" type="url" defaultValue={portalUrl ?? ''} placeholder="https://" className="input w-full" />
      </label>
    </>
  )
}

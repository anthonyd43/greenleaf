'use client'

import { useId, useState } from 'react'
import { ExternalLink, Pencil } from 'lucide-react'
import { SaveForm } from '@/components/settings/save-form'
import { IconSquare } from '@/components/ui/icon-square'
import { updateUtility } from '@/lib/actions/settings'
import { MAX_INTERVAL_MONTHS } from '@/lib/fixed-bills'
import { formatCents } from '@/lib/money'

export type UtilityRowData = {
  id: number
  name: string
  splitMethod: 'even' | 'person_day'
  /** Set for a personal utility, which its owner pays in full. */
  owner: string | null
  /** The shared utility a personal one is metered inside. */
  deductFrom: string | null
  portalUrl: string | null
  fixedAmountCents: number | null
  intervalMonths: number
}

function cadence(months: number): string {
  return months === 1 ? 'every month' : `every ${months} months`
}

export function UtilityRow({ utility: u }: { utility: UtilityRowData }) {
  const [editing, setEditing] = useState(false)
  const formId = useId()
  const splitLabel = u.owner != null ? `Personal · ${u.owner} pays` : u.splitMethod === 'even' ? 'Evenly' : 'By days home'
  const notes = [
    u.deductFrom && `Taken out of ${u.deductFrom} before it is split`,
    u.fixedAmountCents != null && `${formatCents(u.fixedAmountCents)} added ${cadence(u.intervalMonths)}`,
  ].filter(Boolean)

  return (
    <div>
      <div className="row">
        <IconSquare name={u.name} />
        <div className="flex min-w-0 flex-1 items-center gap-3 max-rail:flex-wrap max-rail:gap-x-3.5 max-rail:gap-y-0.5">
          <div className="min-w-0 flex-1 max-rail:basis-full">
            <div className="title">{u.name}</div>
            {notes.map(note => (
              <div key={String(note)} className="meta !whitespace-normal">
                {note}
              </div>
            ))}
          </div>
          <div className="w-40 max-rail:w-auto max-rail:py-[5px]">
            <span className="chip">{splitLabel}</span>
          </div>
          <div className={`w-[100px] max-rail:w-auto ${u.portalUrl ? '' : 'max-rail:hidden'}`}>
            {u.portalUrl && (
              <a
                className="link max-rail:min-h-10"
                href={u.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open portal for ${u.name}`}
              >
                Open portal
                <ExternalLink className="ic s14" />
              </a>
            )}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn max-rail:size-10"
          aria-label={`Edit ${u.name}`}
          aria-expanded={editing}
          aria-controls={formId}
          onClick={() => setEditing(e => !e)}
        >
          <Pencil className="ic" />
        </button>
      </div>

      {editing && (
        <div id={formId} className="px-5 pb-5 max-rail:px-4 max-rail:pb-4">
          <SaveForm
            action={updateUtility}
            saveLabel={`Save ${u.name}`}
            className="well flex flex-col gap-3.5 p-4"
            secondary={
              <button type="button" className="btn ghost max-rail:min-h-10" onClick={() => setEditing(false)}>
                Close
              </button>
            }
          >
            <input type="hidden" name="id" value={u.id} />
            <div className="grid-2 m-1">
              <label className="field">
                <span className="label">Name</span>
                <input name="name" defaultValue={u.name} className="input w-full" required />
              </label>
              {u.owner != null ? (
                <div className="field">
                  <span className="label">Split</span>
                  <input type="hidden" name="splitMethod" value={u.splitMethod} />
                  <span className="t-sm c-2 py-2.5">Personal, {u.owner} pays all of it</span>
                </div>
              ) : (
                <label className="field">
                  <span className="label">Split</span>
                  {/* Keyed: the reset after a save would otherwise bring back the old choice. */}
                  <select key={u.splitMethod} name="splitMethod" defaultValue={u.splitMethod} className="input w-full">
                    <option value="even">Evenly</option>
                    <option value="person_day">By days home</option>
                  </select>
                </label>
              )}
              <label className="field">
                <span className="label">Fixed amount</span>
                <span className="input">
                  <span className="c-2">$</span>
                  <input
                    name="fixedAmount"
                    defaultValue={u.fixedAmountCents != null ? (u.fixedAmountCents / 100).toFixed(2) : ''}
                    placeholder="varies"
                    inputMode="decimal"
                    className="num w-full bg-transparent"
                  />
                </span>
              </label>
              <label className="field">
                <span className="label">Billed</span>
                <select key={u.intervalMonths} name="intervalMonths" defaultValue={u.intervalMonths} className="input w-full">
                  {Array.from({ length: MAX_INTERVAL_MONTHS }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>
                      {n === 1 ? 'Every month' : `Every ${n} months`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="help">
              {u.fixedAmountCents != null
                ? `${formatCents(u.fixedAmountCents)} is added when a cycle starts, ${cadence(u.intervalMonths)}.`
                : 'Leave the amount blank for a bill that changes each time; you enter those yourself.'}
            </p>
            <label className="field">
              <span className="label">Portal link</span>
              <input name="portalUrl" type="url" defaultValue={u.portalUrl ?? ''} placeholder="https://" className="input w-full" />
            </label>
          </SaveForm>
        </div>
      )}
    </div>
  )
}

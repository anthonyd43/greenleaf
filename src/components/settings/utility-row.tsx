'use client'

import { useId, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { SaveForm } from '@/components/settings/save-form'
import { cadence, SplitSelect, UtilityFields } from '@/components/settings/utility-fields'
import { IconSquare } from '@/components/ui/icon-square'
import { updateUtility } from '@/lib/actions/settings'
import { formatCents } from '@/lib/money'

export type UtilityRowData = {
  id: number
  name: string
  splitMethod: 'even' | 'person_day'
  owner: string | null
  deductFrom: string | null
  portalUrl: string | null
  fixedAmountCents: number | null
  intervalMonths: number
  /** Its owner has been removed, so it takes no new bills. */
  retired: boolean
}

export function UtilityRow({ utility: u }: { utility: UtilityRowData }) {
  const [editing, setEditing] = useState(false)
  const formId = useId()
  const splitLabel = u.owner != null ? `Personal · ${u.owner}` : u.splitMethod === 'even' ? 'Evenly' : 'By days home'
  const notes = [
    u.deductFrom && `Taken out of ${u.deductFrom} before it is split`,
    !u.retired && u.fixedAmountCents != null && 'Added when a cycle starts',
    u.retired && `No new bills: ${u.owner} no longer lives here`,
  ].filter(Boolean)
  const amount = u.fixedAmountCents != null ? formatCents(u.fixedAmountCents) : 'Varies'
  const billed = cadence(u.intervalMonths).replace(/^e/, 'E')
  const portal = u.portalUrl && (
    <a
      className="link max-desk:min-h-8"
      href={u.portalUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open portal for ${u.name}`}
    >
      Open
      <ExternalLink className="ic s14" />
    </a>
  )

  return (
    <div>
      <div className="row">
        <IconSquare name={u.name} small />
        <div className="grow">
          <div className="title">{u.name}</div>
          <div className="meta !whitespace-normal @[640px]:hidden">
            {splitLabel} · {amount} · {billed}
          </div>
          {notes.map(note => (
            <div key={String(note)} className="t-cap c-3">
              {note}
            </div>
          ))}
          <div className="@[640px]:hidden">{portal}</div>
        </div>
        <span className="c-2 hidden w-32 truncate @[640px]:block">{splitLabel}</span>
        <span className={`num hidden w-16 @[640px]:block ${u.fixedAmountCents != null ? 'font-medium' : 'c-3'}`}>{amount}</span>
        <span className="c-2 hidden w-24 @[640px]:block">{billed}</span>
        <span className="hidden w-14 @[640px]:block">{portal || <span className="c-3">—</span>}</span>
        <button
          type="button"
          className="btn ghost sm w-16"
          aria-label={`Edit ${u.name}`}
          aria-expanded={editing}
          aria-controls={formId}
          onClick={() => setEditing(e => !e)}
        >
          Edit
        </button>
      </div>

      {editing && (
        <div id={formId} className="px-5 pt-1 pb-5 max-desk:px-3.5">
          <SaveForm
            action={updateUtility}
            saveLabel={`Save ${u.name}`}
            className="well flex flex-col gap-3.5 p-4"
            secondary={
              <button type="button" className="btn ghost sm" onClick={() => setEditing(false)}>
                Close
              </button>
            }
          >
            <input type="hidden" name="id" value={u.id} />
            <UtilityFields
              defaults={u}
              split={
                u.owner != null ? (
                  <div className="field">
                    <span className="label">Split</span>
                    <input type="hidden" name="splitMethod" value={u.splitMethod} />
                    <span className="c-2 py-2.5">Personal, billed to {u.owner} in full</span>
                  </div>
                ) : (
                  <SplitSelect defaultValue={u.splitMethod} />
                )
              }
            />
          </SaveForm>
        </div>
      )}
    </div>
  )
}

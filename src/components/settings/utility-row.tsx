'use client'

import { useId, useState } from 'react'
import { ExternalLink, Pencil } from 'lucide-react'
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
  const splitLabel = u.owner != null ? `Personal · billed to ${u.owner}` : u.splitMethod === 'even' ? 'Evenly' : 'By days home'
  const notes = [
    u.deductFrom && `Taken out of ${u.deductFrom} before it is split`,
    !u.retired && u.fixedAmountCents != null && `${formatCents(u.fixedAmountCents)} added ${cadence(u.intervalMonths)}`,
    u.retired && `No new bills: ${u.owner} no longer lives here`,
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
              <button type="button" className="btn ghost" onClick={() => setEditing(false)}>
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
                    <span className="t-sm c-2 py-2.5">Personal, billed to {u.owner} in full</span>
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

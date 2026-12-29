'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { CreateForm } from '@/components/settings/create-form'
import { SplitSelect, UtilityFields } from '@/components/settings/utility-fields'
import { createUtility } from '@/lib/actions/settings'

type Person = { id: number; first: string }

export function AddUtility({ people, children }: { people: Person[]; children: React.ReactNode }) {
  const [adding, setAdding] = useState(false)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="t-section">Utilities</h2>
          <p className="c-2 mt-0.5">
            How each bill is split. A utility with a fixed amount has its bill added when a cycle starts.
          </p>
        </div>
        {!adding && (
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            <Plus className="ic s14" />
            Add utility
          </button>
        )}
      </div>

      {adding && (
        <div className="card">
          <NewUtilityForm people={people} onClose={() => setAdding(false)} />
        </div>
      )}
      {children}
    </>
  )
}

function NewUtilityForm({ people, onClose }: { people: Person[]; onClose: () => void }) {
  const [ownerId, setOwnerId] = useState('')
  const owner = people.find(p => String(p.id) === ownerId)
  return (
    <CreateForm
      action={createUtility}
      submitLabel="Add utility"
      pendingLabel="Adding…"
      submitClassName="btn sm"
      doneLabel="Added"
      onDone={onClose}
      className="flex flex-col gap-3.5"
      secondary={
        <button type="button" className="btn ghost" onClick={onClose}>
          Cancel
        </button>
      }
    >
      <UtilityFields
        autoFocus
        wideName
        help="Leave the amount blank for a bill that changes each time. A fixed amount is added when the next cycle starts, not to one that is already open."
        split={
          <>
            <label className="field">
              <span className="label">Billed to</span>
              <select name="ownerId" value={ownerId} onChange={e => setOwnerId(e.target.value)} className="input w-full">
                <option value="">Everyone</option>
                {people.map(p => (
                  <option key={p.id} value={p.id}>
                    Only {p.first} (personal)
                  </option>
                ))}
              </select>
            </label>
            {owner ? (
              <div className="field">
                <span className="label">Split</span>
                <span className="c-2 py-2.5">Personal, billed to {owner.first} in full</span>
              </div>
            ) : (
              <SplitSelect />
            )}
          </>
        }
      />
    </CreateForm>
  )
}

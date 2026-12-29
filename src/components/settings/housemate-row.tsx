'use client'

import { useId, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { RemoveHousemate } from '@/components/settings/remove-housemate'
import { SaveForm } from '@/components/settings/save-form'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { updateHousemate } from '@/lib/actions/settings'

export type HousemateRowData = {
  id: number
  name: string
  email: string
  venmoUsername: string | null
  isViewer: boolean
  removable: boolean
  /** The cycle in which their personal bill keeps them from being removed. */
  billedIn: string | null
}

export function HousemateRow({
  housemate: m,
  openCycleName,
}: {
  housemate: HousemateRowData
  openCycleName: string | null
}) {
  const [editing, setEditing] = useState(false)
  const formId = useId()
  const first = m.name.split(' ')[0]

  const venmo = m.venmoUsername ? (
    <span className="c-2">@{m.venmoUsername}</span>
  ) : (
    <button
      type="button"
      className="c-warn inline-flex items-center gap-1.5 font-medium max-desk:min-h-8"
      aria-label={`Add a Venmo username for ${first}`}
      aria-controls={formId}
      onClick={() => setEditing(true)}
    >
      <CircleAlert className="ic s14" aria-hidden="true" />
      Add username
    </button>
  )

  return (
    <div>
      <div className="row">
        <Avatar name={m.name} me={m.isViewer} size={28} />
        <div className="grow">
          <div className="flex items-center gap-2">
            <span className="title">{m.name}</span>
            {m.isViewer && <Badge variant="open">You</Badge>}
          </div>
          <div className="meta @[640px]:hidden">{m.email}</div>
          <div className="t-cap @[640px]:hidden">{venmo}</div>
        </div>
        <span className="c-2 hidden w-52 truncate @[640px]:block">{m.email}</span>
        <span className="hidden w-36 truncate @[640px]:block">{venmo}</span>
        <button
          type="button"
          className="btn ghost sm w-16"
          aria-label={`Edit ${first}`}
          aria-expanded={editing}
          aria-controls={formId}
          onClick={() => setEditing(e => !e)}
        >
          Edit
        </button>
      </div>

      {editing && (
        <div id={formId} className="flex flex-col items-start gap-3 px-5 pt-1 pb-5 max-desk:px-3.5">
          <SaveForm
            action={updateHousemate}
            saveLabel={`Save ${first}'s details`}
            className="well flex w-full flex-col gap-3.5 p-4"
            secondary={
              <button type="button" className="btn ghost sm" onClick={() => setEditing(false)}>
                Close
              </button>
            }
          >
            <input type="hidden" name="id" value={m.id} />
            <label className="field">
              <span className="label">Name</span>
              <input name="name" defaultValue={m.name} className="input w-full" required />
            </label>
            <label className="field">
              <span className="label">Email</span>
              <input name="email" type="email" defaultValue={m.email} className="input w-full" required />
              {m.isViewer && (
                <span className="help">
                  If you change this, sign in again with the new address before saving anything else.
                </span>
              )}
            </label>
            <div className="field">
              <label className="field">
                <span className="label">Venmo username</span>
                <input name="venmoUsername" defaultValue={m.venmoUsername ?? ''} placeholder="username" className="input w-full" />
              </label>
              {!m.venmoUsername && (
                <p className="help c-warn">Add a Venmo username so {first} can be sent payment requests</p>
              )}
            </div>
          </SaveForm>
          {m.billedIn && (
            <p className="help">
              {first} can’t be removed yet: they have a personal bill in {m.billedIn}. Finalize that cycle or delete the
              bill first.
            </p>
          )}
          {m.removable && (
            <div className="w-full">
              <RemoveHousemate id={m.id} first={first} openCycleName={openCycleName} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

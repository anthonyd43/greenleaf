'use client'

import { useState } from 'react'
import { Lock, Trash2 } from 'lucide-react'
import { ConfirmButton } from '@/components/confirm-button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { deleteAbsence } from '@/lib/actions/absences'

export type Trip = {
  id: number
  housemateId: number
  name: string
  days: number
  dates: string
  note: string | null
  lockedMonths: string[]
}

export function TripList({ trips }: { trips: Trip[] }) {
  const [picked, setPicked] = useState<number | null>(null)
  const travellers = [...new Map(trips.map(t => [t.housemateId, t.name]))].sort(([a], [b]) => a - b)
  const filter = travellers.some(([id]) => id === picked) ? picked : null
  const shown = filter == null ? trips : trips.filter(t => t.housemateId === filter)

  return (
    <Card flush role="group" aria-label="Trips">
      <div className="card-h">
        <h2 className="t-card">Trips</h2>
      </div>
      {trips.length === 0 ? (
        <p className="t-sm c-2 px-5 pb-5 max-desk:px-4">No trips logged.</p>
      ) : (
        <>
          <div className="chips px-5 pb-4 max-desk:px-4 max-desk:pb-3" role="group" aria-label="Filter trips">
            {[[null, 'All'] as const, ...travellers].map(([id, label]) => (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setPicked(id)}
                className={`chip ${filter === id ? 'on' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="rows border-t border-border-subtle">
            {shown.map(t => (
              <div key={t.id} className="row">
                <div className="grow">
                  <div className="title">
                    {t.name} · {t.days} {t.days === 1 ? 'day' : 'days'}
                  </div>
                  <div className="meta !whitespace-normal">
                    {t.dates}
                    {t.note ? ` · ${t.note}` : ''}
                  </div>
                  {t.lockedMonths.length > 0 && (
                    <Badge variant="finalized" className="has-ic mt-1.5 whitespace-normal">
                      <Lock className="ic s12" aria-hidden="true" />
                      {t.lockedMonths.join(' and ')} locked
                    </Badge>
                  )}
                </div>
                <ConfirmButton
                  action={deleteAbsence}
                  fields={{ id: t.id }}
                  message="Delete this trip?"
                  confirmLabel="Delete"
                  triggerClassName="icon-btn danger max-desk:size-10"
                  triggerLabel={`Delete ${t.name}'s trip, ${t.dates}`}
                >
                  <Trash2 className="ic" />
                </ConfirmButton>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}

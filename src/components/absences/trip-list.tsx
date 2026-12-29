'use client'

import { useState } from 'react'
import { Lock, Trash2 } from 'lucide-react'
import { ConfirmButton } from '@/components/confirm-button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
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
      <div className="card-h flex-wrap">
        <h2 className="t-card">Trips</h2>
        {trips.length > 0 && (
          <div className="seg" role="group" aria-label="Filter trips">
            {[[null, 'All'] as const, ...travellers].map(([id, label]) => (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setPicked(id)}
                className={filter === id ? 'on' : undefined}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {trips.length === 0 ? (
        <p className="row c-2 border-t border-line">No trips logged.</p>
      ) : (
        <div className="rows border-t border-line">
          {shown.map(t => (
            <div key={t.id} className="row tall">
              <Avatar name={t.name} size={28} />
              <div className="grow">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">{t.name}</span>
                  <span className="c-2 num">
                    {t.days} {t.days === 1 ? 'day' : 'days'}
                  </span>
                  {t.lockedMonths.length > 0 && (
                    <Badge variant="finalized" className="has-ic whitespace-normal">
                      <Lock className="ic s12" aria-hidden="true" />
                      {t.lockedMonths.join(' and ')} locked
                    </Badge>
                  )}
                </div>
                <div className="meta !whitespace-normal num">
                  {t.dates}
                  {t.note ? ` · ${t.note}` : ''}
                </div>
              </div>
              <ConfirmButton
                action={deleteAbsence}
                fields={{ id: t.id }}
                message="Delete this trip?"
                confirmLabel="Delete"
                triggerClassName="icon-btn danger max-desk:size-10"
                triggerLabel={`Delete ${t.name}'s trip, ${t.dates}`}
              >
                <Trash2 className="ic s14" />
              </ConfirmButton>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

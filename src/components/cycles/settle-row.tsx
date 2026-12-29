'use client'

import Link from 'next/link'
import { useOptimistic, useTransition } from 'react'
import { twMerge } from 'tailwind-merge'
import { VenmoButton } from '@/components/venmo-button'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { markVenmoRequested, setPaymentPaid } from '@/lib/actions/cycle'
import { formatCents } from '@/lib/money'
import { PAYMENT_STATE, paymentState } from '@/lib/status'

const SMALL = 'btn sm'

export function SettleRow({
  paymentId,
  name,
  me,
  lead,
  amountDueCents,
  paid,
  venmoRequested,
  venmoUsername,
  venmoHref,
}: {
  paymentId: number
  name: string
  me: boolean
  /** This row holds the page's primary action. */
  lead: boolean
  amountDueCents: number
  paid: boolean
  venmoRequested: boolean
  venmoUsername: string | null
  venmoHref: string | null
}) {
  const [shownPaid, setShownPaid] = useOptimistic(paid)
  const [pending, startTransition] = useTransition()
  const state = paymentState({ paid: shownPaid, venmoRequested })
  const first = name.split(' ')[0]

  function toggle() {
    if (pending) return
    const next = !shownPaid
    startTransition(async () => {
      setShownPaid(next)
      await setPaymentPaid(paymentId, next)
    })
  }

  // A request is the next step until one has gone out; after that, marking it paid is.
  const canRequest = state !== 'paid' && !me && venmoHref != null
  const requestLead = lead && state === 'unpaid' && canRequest
  const toggleLook = state === 'paid' ? 'ghost' : lead && !requestLead ? 'primary' : undefined

  return (
    <div className="row tall @max-[640px]:grid @max-[640px]:grid-cols-[36px_minmax(0,1fr)_auto] @max-[640px]:gap-y-2 @max-[640px]:[grid-template-areas:'av_who_amt'_'av_who_badge'_'act_act_act']">
      <Avatar name={name} me={me} className="@max-[640px]:[grid-area:av]" />
      <div className="grow @max-[640px]:[grid-area:who]">
        <div className="title">{me ? `${first} (you)` : first}</div>
        <div className="meta @max-[640px]:whitespace-normal">
          {me ? (
            'Your share'
          ) : venmoUsername ? (
            `@${venmoUsername}`
          ) : (
            <>
              No Venmo username yet ·{' '}
              <Link href="/settings" className="link max-desk:-my-2 max-desk:py-2">Add in Settings</Link>
            </>
          )}
        </div>
      </div>
      <span className="w-24 flex-none @max-[640px]:w-auto @max-[640px]:justify-self-end @max-[640px]:[grid-area:badge]">
        <Badge variant={PAYMENT_STATE[state].badge}>{PAYMENT_STATE[state].label}</Badge>
      </span>
      <span className="money w-20 text-right @max-[640px]:justify-self-end @max-[640px]:[grid-area:amt]">{formatCents(amountDueCents)}</span>
      <div className="flex w-52 flex-none justify-end gap-2 @max-[640px]:w-auto @max-[640px]:justify-start @max-[640px]:[grid-area:act]">
        {canRequest && (
          <VenmoButton
            href={venmoHref}
            onTapAction={() => markVenmoRequested(paymentId)}
            className={twMerge(SMALL, requestLead ? 'primary' : state === 'requested' ? 'ghost' : undefined)}
            label={`${state === 'requested' ? 'Remind' : 'Request from'} ${first}`}
          >
            {state === 'requested' ? 'Remind' : 'Request'}
          </VenmoButton>
        )}
        {/* One button for both directions, never natively disabled, so it keeps keyboard focus. */}
        <button
          type="button"
          className={twMerge(SMALL, toggleLook)}
          aria-label={state === 'paid' ? `Undo: ${first} paid` : `Mark paid: ${first}`}
          aria-disabled={pending}
          onClick={toggle}
        >
          {state === 'paid' ? 'Undo' : 'Mark paid'}
        </button>
      </div>
    </div>
  )
}

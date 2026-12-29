'use client'

import Link from 'next/link'
import { useOptimistic, useTransition } from 'react'
import { twMerge } from 'tailwind-merge'
import { VenmoButton } from '@/components/venmo-button'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { markVenmoRequested, togglePayment } from '@/lib/actions/cycle'
import { formatCents } from '@/lib/money'
import { PAYMENT_STATE, paymentState } from '@/lib/status'

const SMALL = 'btn sm max-rail:min-h-10'

export function SettleRow({
  paymentId,
  name,
  me,
  amountDueCents,
  paid,
  venmoRequested,
  venmoUsername,
  venmoHref,
}: {
  paymentId: number
  name: string
  /** The signed-in housemate's own row: never a request. */
  me: boolean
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
    startTransition(async () => {
      setShownPaid(!shownPaid)
      const fd = new FormData()
      fd.set('paymentId', String(paymentId))
      fd.set('field', 'paid')
      await togglePayment(fd)
    })
  }

  return (
    <div className="row max-rail:grid max-rail:grid-cols-[36px_auto_1fr_auto] max-rail:gap-y-2.5 max-rail:[grid-template-areas:'av_who_who_amt'_'._badge_act_act']">
      <Avatar name={name} me={me} className="max-rail:[grid-area:av]" />
      <div className="grow max-rail:[grid-area:who]">
        <div className="title">{me ? `${first} (you)` : first}</div>
        <div className="meta max-rail:whitespace-normal">
          {me ? (
            'Your share'
          ) : venmoUsername ? (
            `@${venmoUsername}`
          ) : (
            <>
              No Venmo username yet ·{' '}
              <Link href="/settings" className="link text-xs max-rail:-my-2 max-rail:py-2">Add in Settings</Link>
            </>
          )}
        </div>
      </div>
      <span className="w-[104px] flex-none max-rail:w-auto max-rail:self-center max-rail:[grid-area:badge]">
        <Badge variant={PAYMENT_STATE[state].badge}>{PAYMENT_STATE[state].label}</Badge>
      </span>
      <span className="money min-w-20 text-right max-rail:[grid-area:amt]">{formatCents(amountDueCents)}</span>
      <div className="flex w-[184px] flex-none justify-end gap-2 max-rail:w-auto max-rail:[grid-area:act]">
        {state === 'paid' ? (
          <button
            type="button"
            className={twMerge(SMALL, 'ghost')}
            aria-label={`Undo: ${first} paid`}
            disabled={pending}
            onClick={toggle}
          >
            Undo
          </button>
        ) : (
          <>
            {!me && venmoHref && (
              <VenmoButton
                href={venmoHref}
                onTapAction={() => markVenmoRequested(paymentId)}
                className={twMerge(SMALL, state === 'requested' ? 'glassy' : 'primary')}
                label={`${state === 'requested' ? 'Remind' : 'Request from'} ${first}`}
              >
                {state === 'requested' ? 'Remind' : 'Request'}
              </VenmoButton>
            )}
            <button
              type="button"
              className={twMerge(SMALL, state === 'requested' ? 'primary' : 'glassy')}
              aria-label={`Mark paid: ${first}`}
              disabled={pending}
              onClick={toggle}
            >
              Mark paid
            </button>
          </>
        )}
      </div>
    </div>
  )
}

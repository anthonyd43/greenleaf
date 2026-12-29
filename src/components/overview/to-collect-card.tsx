import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { summarizePayments } from '@/lib/collection'
import { formatCents } from '@/lib/money'
import { PAYMENT_STATE, paymentState, type PaymentState } from '@/lib/status'

type PaymentRow = {
  id: number
  housemateId: number
  amountDueCents: number
  paid: boolean
  venmoRequested: boolean
}

type Mate = { id: number; name: string; venmoUsername: string | null }

function note(state: PaymentState, mate: Mate | undefined, isMe: boolean) {
  if (isMe) return 'Your share'
  if (state === 'requested') return 'Request sent'
  return mate && !mate.venmoUsername ? 'No Venmo username' : 'Not requested yet'
}

/** Dues still open on the last cycle that left 'open'. Renders nothing once every row is paid. */
export function ToCollectCard({
  cycleId,
  cycleName,
  payments,
  housemates,
  meId,
}: {
  cycleId: number
  cycleName: string
  payments: PaymentRow[]
  housemates: Mate[]
  meId: number | undefined
}) {
  const unpaid = payments.filter(p => !p.paid)
  if (unpaid.length === 0) return null
  const summary = summarizePayments(payments)

  return (
    <Card flush>
      <div className="card-h">
        <div>
          <h2 className="t-card">Still unpaid · {cycleName}</h2>
          <p className="t-cap c-2 mt-0.5">
            {summary.paidCount} of {summary.count} housemates paid
          </p>
        </div>
        <span className="money lg">{formatCents(summary.dueCents - summary.paidCents)}</span>
      </div>
      <div className="rows border-t border-border-subtle">
        {unpaid.map(payment => {
          const mate = housemates.find(h => h.id === payment.housemateId)
          const name = mate?.name.split(' ')[0] ?? 'Former housemate'
          const state = paymentState(payment)
          const isMe = payment.housemateId === meId
          return (
            <div key={payment.id} className="row">
              <Avatar name={name} me={isMe} />
              <div className="grow">
                <div className="title">{name}</div>
                <div className="meta">{note(state, mate, isMe)}</div>
              </div>
              <Badge variant={PAYMENT_STATE[state].badge}>{PAYMENT_STATE[state].label}</Badge>
              <span className="money">{formatCents(payment.amountDueCents)}</span>
            </div>
          )
        })}
      </div>
      <div className="card-f">
        <span className="t-cap c-3">Mark payments on the cycle page</span>
        <Link href={`/cycles/${cycleId}`} className="link">
          Settle up
          <ArrowRight className="ic s14" />
        </Link>
      </div>
    </Card>
  )
}

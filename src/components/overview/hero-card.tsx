import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { formatCents } from '@/lib/money'
import { CYCLE_STATUS } from '@/lib/status'

export function HeroCard({
  cycleId,
  shareCents,
  totalCents,
  billCount,
  confirmedCount,
}: {
  cycleId: number
  /** null when the signed-in account is not a housemate. */
  shareCents: number | null
  totalCents: number
  billCount: number
  confirmedCount: number
}) {
  return (
    <Card variant="accent" className="flex flex-col gap-4 p-6 max-rail:p-5">
      <div className="between">
        <h2 className="t-over">Your share · estimate</h2>
        <Badge variant={CYCLE_STATUS.open.badge}>{CYCLE_STATUS.open.label}</Badge>
      </div>
      <div>
        <div className="money hero">{shareCents == null ? '—' : formatCents(shareCents)}</div>
        <p className="t-sm c-2 mt-1.5">
          {billCount === 0 ? 'No bills in yet' : `${confirmedCount} of ${billCount} bills confirmed`}
          {' · updates as bills and absences change'}
        </p>
      </div>
      <CycleStepper status="open" />
      <div className="flex items-center justify-between gap-4 border-t border-border-accent pt-4 max-rail:flex-col max-rail:items-stretch">
        <div>
          <div className="t-cap c-2">Household total</div>
          <div className="money lg">{formatCents(totalCents)}</div>
        </div>
        <Link href={`/cycles/${cycleId}`} className="btn primary">
          Review &amp; finalize
          <ArrowRight className="ic s16" />
        </Link>
      </div>
    </Card>
  )
}

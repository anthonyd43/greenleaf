import Link from 'next/link'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { finalizeCycle } from '@/lib/actions/cycle'
import { cycleShortName, labelToMonth } from '@/lib/cycle-month'
import { listAbsences } from '@/lib/queries'
import type { getCycleBreakdown } from '@/lib/queries'
import { awayDaysInMonth, billsMissingUsage } from '@/components/cycles/facts'
import { SubmitButton } from '@/components/ui/submit-button'

type Breakdown = NonNullable<Awaited<ReturnType<typeof getCycleBreakdown>>>

function Check({ ok, title, children }: { ok: boolean; title: string; children: React.ReactNode }) {
  const Icon = ok ? CircleCheck : CircleAlert
  return (
    <li className="flex items-start gap-2.5">
      <Icon className={ok ? 'ic c-accent mt-0.5' : 'ic c-warn mt-0.5'} aria-hidden="true" />
      <div className="min-w-0">
        <div className="font-medium">{title}</div>
        <div className="t-cap c-2">{children}</div>
      </div>
    </li>
  )
}

export async function FinalizeChecklist({ data }: { data: Breakdown }) {
  const { cycle, billRows, housemates } = data
  const confirmed = billRows.filter(r => r.bill.status === 'confirmed').length
  const drafts = billRows.length - confirmed
  const missing = billsMissingUsage(billRows)
  const month = labelToMonth(cycle.label)
  const short = cycleShortName(cycle.label)
  const away = month ? awayDaysInMonth((await listAbsences()).map(r => r.absence), month) : null
  const awayList = housemates.flatMap(h => {
    const days = away?.get(h.id)
    return days ? [`${h.name.split(' ')[0]} ${days} ${days === 1 ? 'day' : 'days'}`] : []
  })

  const checks = [confirmed > 0, missing.length === 0]
  const passed = checks.filter(Boolean).length + (away ? 1 : 0)
  const count = checks.length + (away ? 1 : 0)

  return (
    <Card variant="accent" role="region" aria-labelledby="ready" className="flex flex-col gap-3.5">
      <div className="between">
        <h2 className="t-card" id="ready">{missing.length === 0 && confirmed > 0 ? 'Ready to finalize?' : 'Not ready to finalize'}</h2>
        <span className="t-cap c-accent num font-medium">{passed} of {count}</span>
      </div>
      <ul className="flex flex-col gap-3">
        <Check
          ok={confirmed > 0}
          title={confirmed === 0 ? 'No confirmed bills yet' : `${confirmed} ${confirmed === 1 ? 'bill' : 'bills'} confirmed`}
        >
          {drafts > 0 ? `${drafts} ${drafts === 1 ? 'draft is' : 'drafts are'} left out` : 'No drafts left out'}
        </Check>
        {missing.map(({ bill, utility }) => (
          <Check key={bill.id} ok={false} title={`${utility.name} has no usage period`}>
            This blocks finalizing.{' '}
            <Link href={`/bills/${bill.id}`} className="link underline max-desk:-my-2.5 max-desk:py-2.5">
              Add it to the {utility.name} bill
            </Link>
          </Check>
        ))}
        {missing.length === 0 && (
          <Check ok title="Usage periods set">Every usage bill has a usage period</Check>
        )}
        {away && (
          <Check ok title={awayList.length > 0 ? 'Absences logged' : `No absences logged for ${short}`}>
            {awayList.length > 0 && `${awayList.join(', ')} · `}
            <Link href="/absences" className="link max-desk:-my-2.5 max-desk:py-2.5">Absences</Link>
          </Check>
        )}
      </ul>
      <p className="t-cap c-2 border-t border-line pt-3.5">
        Finalizing freezes these amounts and creates each housemate’s dues. You can still reopen later.
      </p>
      <form action={finalizeCycle} className="flex flex-col gap-2">
        <input type="hidden" name="cycleId" value={cycle.id} />
        <SubmitButton className="btn primary lg full" pendingLabel="Finalizing…" disabled={missing.length > 0}>
          Finalize {short}
        </SubmitButton>
        <Link href="/cycles" className="btn ghost full">Not yet</Link>
      </form>
    </Card>
  )
}

import Link from 'next/link'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { finalizeCycle } from '@/lib/actions/cycle'
import { labelToMonth } from '@/lib/cycle-month'
import { listAbsences } from '@/lib/queries'
import type { getCycleBreakdown } from '@/lib/queries'
import { awayDaysInMonth, billsMissingUsage, cycleShortName } from '@/components/cycles/facts'
import { FinalizeButton } from '@/components/cycles/finalize-button'

type Breakdown = NonNullable<Awaited<ReturnType<typeof getCycleBreakdown>>>

const OK = <CircleCheck className="ic mt-px text-status-paid" />
const WARN = <CircleAlert className="ic mt-px text-status-unpaid" />

/** What was checked before finalizing, what finalizing does, and the button. */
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

  return (
    <section className="glass accent card" aria-labelledby="ready">
      <h2 className="t-section mb-3.5" id="ready">Ready to finalize?</h2>
      <ul className="flex flex-col gap-2.5">
        <li className="flex items-start gap-2.5">
          {confirmed > 0 ? OK : WARN}
          <span>
            {confirmed === 0 ? 'No confirmed bills yet' : `${confirmed} ${confirmed === 1 ? 'bill' : 'bills'} confirmed`}
            {drafts > 0 && ` · ${drafts} ${drafts === 1 ? 'draft is' : 'drafts are'} left out`}
          </span>
        </li>
        {missing.map(({ bill, utility }) => (
          <li key={bill.id} className="flex items-start gap-2.5">
            {WARN}
            <span>
              {utility.name} has no usage period, which blocks finalizing.{' '}
              <Link href={`/bills/${bill.id}`} className="link text-sm underline max-rail:-my-2.5 max-rail:py-2.5">
                Add it to the {utility.name} bill
              </Link>
            </span>
          </li>
        ))}
        {missing.length === 0 && (
          <li className="flex items-start gap-2.5">{OK}<span>Every usage bill has a usage period</span></li>
        )}
        {away && (
          <li className="flex items-start gap-2.5">
            {awayList.length > 0 ? OK : <Info className="ic mt-px c-2" />}
            <span>
              {awayList.length > 0 ? `Absences logged: ${awayList.join(', ')}` : `No absences logged for ${short}`}
              {' · '}
              <Link href="/absences" className="link text-sm max-rail:-my-2.5 max-rail:py-2.5">Absences</Link>
            </span>
          </li>
        )}
      </ul>
      <p className="t-sm c-2 my-4 flex items-start gap-2.5 border-t border-border-accent pt-4">
        <Info className="ic" />
        Finalizing freezes these amounts and creates each housemate’s dues. You can still reopen later.
      </p>
      <form action={finalizeCycle} className="hstack">
        <input type="hidden" name="cycleId" value={cycle.id} />
        <FinalizeButton blocked={missing.length > 0}>Finalize {short}</FinalizeButton>
        <Link href="/cycles" className="btn ghost">Not yet</Link>
      </form>
    </section>
  )
}

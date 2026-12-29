import Link from 'next/link'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { daysLeftInMonth, labelToMonth } from '@/lib/cycle-month'
import { formatCents } from '@/lib/money'
import { getCycleTotals, listBills, listCycleCollections, listHousemates, listPayments } from '@/lib/queries'
import { CYCLE_STATUS, paymentState } from '@/lib/status'
import { getViewer } from '@/lib/viewer'
import type { CollectionSummary } from '@/lib/collection'
import { cycleName } from '@/components/cycles/facts'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { PageHeader } from '@/components/ui/page-header'

export const dynamic = 'force-dynamic'

type CycleTotal = Awaited<ReturnType<typeof getCycleTotals>>[number]

/** Makes the heading link cover its whole card. */
const COVER = 'after:absolute after:inset-0 after:rounded-[inherit]'

export default async function CyclesPage() {
  const [totals, billRows, collections] = await Promise.all([
    getCycleTotals(),
    listBills(),
    listCycleCollections(),
  ])
  const newestFirst = [...totals].reverse()
  const open = newestFirst.filter(c => c.status === 'open')
  const settling = newestFirst.filter(c => c.status === 'finalized' || c.status === 'requested')
  const settled = newestFirst.filter(c => c.status === 'settled')
  const maxTotal = Math.max(1, ...settled.map(c => c.totalCents))
  const avg = settled.length
    ? Math.round(settled.reduce((a, c) => a + c.totalCents, 0) / settled.length)
    : 0
  const billCount = (cycleId: number) => {
    const n = billRows.filter(r => r.bill.cycleId === cycleId && r.bill.status === 'confirmed').length
    return `${n} ${n === 1 ? 'bill' : 'bills'}`
  }
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="mx-auto flex max-w-[900px] flex-col gap-5 max-rail:gap-4">
      <PageHeader title="Cycles" sub="Every month’s bills, splits and settlement" />

      {open.length === 0 && <StartCycleCard />}

      {open.map(c => {
        const month = labelToMonth(c.label)
        const left = month ? daysLeftInMonth(month, today) : null
        return (
          <section
            key={c.cycleId}
            className="glass accent card flex flex-col gap-4 p-6 max-rail:p-5"
            aria-label="Current cycle"
          >
            <div className="between">
              <h2 className="t-title">
                <Link href={`/cycles/${c.cycleId}`} className={COVER}>{cycleName(c.label)}</Link>
              </h2>
              <Badge variant={CYCLE_STATUS.open.badge}>{CYCLE_STATUS.open.label}</Badge>
            </div>
            <CycleStepper status={c.status} />
            <div className="between border-t border-border-accent pt-4 max-rail:flex-col max-rail:items-stretch">
              <div>
                <div className="t-cap c-2">Household total</div>
                <div className="money lg">{formatCents(c.totalCents)}</div>
                <p className="t-cap c-2 mt-1">
                  Cycle #{c.cycleNumber} · {billCount(c.cycleId)}
                  {left != null && ` · ${left} ${left === 1 ? 'day' : 'days'} left`}
                </p>
              </div>
              <Link href={`/cycles/${c.cycleId}`} className="btn primary relative z-10">
                Review &amp; finalize
                <ArrowRight className="ic s16" />
              </Link>
            </div>
          </section>
        )
      })}

      {settling.length > 0 && (
        <>
          <h2 className="t-over mt-2 px-1">Needs settling</h2>
          {settling.map(c => (
            <SettlingCard key={c.cycleId} cycle={c} collection={collections.get(c.cycleId)} />
          ))}
        </>
      )}

      {settled.length > 0 && (
        <>
          <div className="between mt-2 px-1">
            <h2 className="t-over">Settled</h2>
            <span className="t-cap c-2 num">avg {formatCents(avg)} per cycle</span>
          </div>
          <section className="glass card flush" aria-label="Settled cycles">
            <div className="rows">
              {settled.map(c => (
                <Link key={c.cycleId} href={`/cycles/${c.cycleId}`} className="row">
                  <div className="grow">
                    <div className="title">{cycleName(c.label)}</div>
                    <div className="meta">Cycle #{c.cycleNumber} · {billCount(c.cycleId)}</div>
                  </div>
                  <span className="bar only-d mr-3 w-[220px] flex-none" aria-hidden="true">
                    <i style={{ width: `${Math.round((c.totalCents / maxTotal) * 100)}%` }} />
                  </span>
                  <Badge variant={CYCLE_STATUS.settled.badge}>{CYCLE_STATUS.settled.label}</Badge>
                  <span className="money min-w-[68px] text-right max-rail:min-w-0">{formatCents(c.totalCents)}</span>
                  <ChevronRight className="ic s16 c-3" />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

async function SettlingCard({ cycle, collection }: { cycle: CycleTotal; collection: CollectionSummary | undefined }) {
  const name = cycleName(cycle.label)
  const href = `/cycles/${cycle.cycleId}`
  const percent = collection?.dueCents ? Math.round((collection.paidCents / collection.dueCents) * 100) : 0
  // An imported cycle has no payment rows, so there is nothing to settle on its page.
  const action = collection ? 'Settle up' : 'View cycle'

  return (
    <section className="glass card flex flex-col gap-3.5" aria-label={`${name}, needs settling`}>
      <div className="between max-rail:items-start">
        <div className="hstack wrap gap-x-3 gap-y-1.5">
          <h3 className="t-section">
            <Link href={href} className={COVER}>{name}</Link>
          </h3>
          <Badge variant={CYCLE_STATUS[cycle.status].badge}>{CYCLE_STATUS[cycle.status].label}</Badge>
        </div>
        <span className="money lg">{formatCents(cycle.totalCents)}</span>
      </div>
      {collection && (
        <div>
          <div className="t-sm num mb-2">
            Collected {formatCents(collection.paidCents)} of {formatCents(collection.dueCents)}
          </div>
          <div className="bar" role="img" aria-label={`${percent}% collected`}>
            <i style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}
      <div className="between max-rail:-mb-2 max-rail:flex-col max-rail:items-start max-rail:gap-0.5">
        <span className="t-cap c-2 text-balance">{collection && <WhoOwes cycleId={cycle.cycleId} />}</span>
        <Link href={href} className="link relative z-10 flex-none max-rail:min-h-10" aria-label={`${action} ${name}`}>
          {action}
          <ArrowRight className="ic s14" />
        </Link>
      </div>
    </section>
  )
}

/** "1 of 4 housemates paid · Priya requested · Leo not requested" */
async function WhoOwes({ cycleId }: { cycleId: number }) {
  const [rows, mates, viewer] = await Promise.all([listPayments(cycleId), listHousemates(), getViewer()])
  const meId = viewer?.housemate?.id
  const paid = rows.filter(r => r.paid).length
  const noneSent = rows.every(r => !r.paid && !r.venmoRequested)
  const owing = rows.flatMap(r => {
    const state = paymentState(r)
    if (state === 'paid') return []
    if (r.housemateId === meId) return ['your share unpaid']
    const mate = mates.find(h => h.id === r.housemateId)
    if (!mate) return []
    return [`${mate.name.split(' ')[0]} ${state === 'requested' ? 'requested' : 'not requested'}`]
  })
  return [`${paid} of ${rows.length} housemates paid`, ...(noneSent ? ['requests not sent yet'] : owing)].join('\u00a0· ')
}

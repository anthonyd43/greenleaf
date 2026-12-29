import Link from 'next/link'
import { ArrowRight, ChevronRight, Plus } from 'lucide-react'
import { cycleName, labelToMonth } from '@/lib/cycle-month'
import { formatCents } from '@/lib/money'
import { getCycleTotals, listBills, listAllHousemates, listCycleCollections, listPayments } from '@/lib/queries'
import { CYCLE_STATUS, paymentState } from '@/lib/status'
import { getViewer } from '@/lib/viewer'
import type { CollectionSummary } from '@/lib/collection'
import { StartCycleCard } from '@/components/start-cycle-card'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CycleStepper } from '@/components/ui/cycle-stepper'
import { DaysLeft } from '@/components/ui/days-left'
import { PageHeader } from '@/components/ui/page-header'

export const dynamic = 'force-dynamic'

type CycleTotal = Awaited<ReturnType<typeof getCycleTotals>>[number]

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

  return (
    <div className="page narrow">
      <PageHeader title="Cycles" sub="Every month’s bills, splits and settlement" />

      {open.length === 0 && <StartCycleCard />}

      {(open.length > 0 || settling.length > 0) && (
        <div className="grid gap-6 max-desk:gap-[18px] wide:grid-cols-[repeat(auto-fit,minmax(420px,1fr))]">
          {settling.map((c, i) => (
            <SettlingCard
              key={c.cycleId}
              cycle={c}
              billCount={billCount(c.cycleId)}
              collection={collections.get(c.cycleId)}
              // With no open cycle, starting one is the primary action instead.
              lead={i === 0 && open.length > 0}
            />
          ))}
          {open.map(c => {
            const month = labelToMonth(c.label)
            const name = cycleName(c.label)
            return (
              <Card key={c.cycleId} role="region" aria-label="Current cycle" className="flex flex-col gap-4 p-6 max-desk:p-4">
                <div className="between">
                  <span className="t-over">Current cycle</span>
                  <Badge variant={CYCLE_STATUS.open.badge}>{CYCLE_STATUS.open.label}</Badge>
                </div>
                <div className="between items-end">
                  <div>
                    <h2 className="t-section">
                      <Link href={`/cycles/${c.cycleId}`}>{name}</Link>
                    </h2>
                    <p className="t-cap c-2 mt-0.5">
                      Cycle #{c.cycleNumber} · {billCount(c.cycleId)}
                      {month && <DaysLeft month={month} />}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="t-cap c-3">Household total</div>
                    <div className="money lg">{formatCents(c.totalCents)}</div>
                  </div>
                </div>
                <CycleStepper status={c.status} wide />
                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <Link href={`/cycles/${c.cycleId}`} className={settling.length === 0 ? 'btn primary' : 'btn'}>
                    Review &amp; finalize
                    <ArrowRight className="ic s14" />
                  </Link>
                  <Link href="/bills?add=1" className="btn ghost">
                    <Plus className="ic s14" />
                    Add bill
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {settled.length > 0 && (
        <Card flush role="region" aria-label="Settled cycles" className="@container">
          <div className="card-h">
            <h2 className="t-card">Settled</h2>
            <span className="t-cap c-3 num">
              {settled.length} {settled.length === 1 ? 'cycle' : 'cycles'} · avg {formatCents(avg)}
            </span>
          </div>
          <div className="th" aria-hidden="true">
            <span className="flex-1">Cycle</span>
            <span className="hidden w-20 @[640px]:block">Bills</span>
            <span className="hidden w-60 @[640px]:block">Compared to highest</span>
            <span className="hidden w-24 @[640px]:block">Status</span>
            <span className="w-20 text-right">Total</span>
            <span className="w-4" />
          </div>
          <div className="rows border-t border-line">
            {settled.map(c => (
              <Link key={c.cycleId} href={`/cycles/${c.cycleId}`} className="row">
                <span className="grow">
                  <span className="title block">{cycleName(c.label)}</span>
                  <span className="meta block @[640px]:hidden">Cycle #{c.cycleNumber} · {billCount(c.cycleId)}</span>
                  <span className="meta num hidden @[640px]:block">Cycle #{c.cycleNumber}</span>
                </span>
                <span className="c-2 num hidden w-20 @[640px]:block">{billCount(c.cycleId)}</span>
                <span className="hidden w-60 @[640px]:block" aria-hidden="true">
                  <span className="bar mu">
                    <i style={{ width: `${Math.round((c.totalCents / maxTotal) * 100)}%` }} />
                  </span>
                </span>
                <span className="hidden w-24 @[640px]:block">
                  <Badge variant={CYCLE_STATUS.settled.badge}>{CYCLE_STATUS.settled.label}</Badge>
                </span>
                <span className="money w-20 text-right">{formatCents(c.totalCents)}</span>
                <ChevronRight className="ic s14 c-3" />
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

async function SettlingCard({
  cycle,
  billCount,
  collection,
  lead,
}: {
  cycle: CycleTotal
  billCount: string
  collection: CollectionSummary | undefined
  lead: boolean
}) {
  const name = cycleName(cycle.label)
  const href = `/cycles/${cycle.cycleId}`
  const percent = collection?.dueCents ? Math.round((collection.paidCents / collection.dueCents) * 100) : 0
  const action = collection ? 'Settle up' : 'View cycle'

  return (
    <Card variant="warn" role="region" aria-label={`${name}, needs settling`} className="flex flex-col gap-4 p-6 max-desk:p-4">
      <div className="between">
        <span className="t-over c-warn">Needs settling</span>
        <Badge variant={CYCLE_STATUS[cycle.status].badge}>{CYCLE_STATUS[cycle.status].label}</Badge>
      </div>
      <div className="between items-end">
        <div>
          <h2 className="t-section">
            <Link href={href}>{name}</Link>
          </h2>
          <p className="t-cap c-2 mt-0.5">
            Cycle #{cycle.cycleNumber} · {billCount} · {formatCents(cycle.totalCents)} total
          </p>
        </div>
        {collection && (
          <div className="text-right">
            <div className="t-cap c-3">Outstanding</div>
            <div className="money lg">{formatCents(collection.dueCents - collection.paidCents)}</div>
          </div>
        )}
      </div>
      {collection && (
        <div className="flex flex-col gap-1.5">
          <div className="bar" role="img" aria-label={`${percent}% collected`}>
            <i style={{ width: `${percent}%` }} />
          </div>
          <div className="t-cap num flex flex-wrap justify-between gap-x-3 gap-y-0.5">
            <span className="c-2">
              Collected {formatCents(collection.paidCents)} of {formatCents(collection.dueCents)}
            </span>
            <span className="c-3">
              <WhoOwes cycleId={cycle.cycleId} />
            </span>
          </div>
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link href={href} className={lead ? 'btn primary' : 'btn'} aria-label={`${action} ${name}`}>
          {action}
          <ArrowRight className="ic s14" />
        </Link>
        {collection && (
          <Link href={`${href}#splits`} className="btn ghost" aria-label={`View splits for ${name}`}>
            View splits
          </Link>
        )}
      </div>
    </Card>
  )
}

async function WhoOwes({ cycleId }: { cycleId: number }) {
  const [rows, mates, viewer] = await Promise.all([listPayments(cycleId), listAllHousemates(), getViewer()])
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

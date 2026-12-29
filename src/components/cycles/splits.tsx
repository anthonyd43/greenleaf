import { ChevronDown } from 'lucide-react'
import { cycleTotalCents, isPersonalUtility } from '@/lib/cycle-total'
import { formatCents } from '@/lib/money'
import { inclusiveDays } from '@/lib/split/engine'
import type { getCycleBreakdown } from '@/lib/queries'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { IconSquare } from '@/components/ui/icon-square'
import { chargingBreakdown, joinNames } from '@/components/cycles/facts'

type Breakdown = NonNullable<Awaited<ReturnType<typeof getCycleBreakdown>>>

/** Every bill's share per housemate: a table on desktop, one card per housemate on a phone. */
export function Splits({ data, meId, note }: { data: Breakdown; meId: number | undefined; note: string }) {
  const { billRows, housemates, splits, dues } = data
  const confirmed = billRows.filter(r => r.bill.status === 'confirmed').reverse()
  const total = cycleTotalCents(billRows)
  const { insideBill } = chargingBreakdown(billRows)

  const share = (billId: number, housemateId: number) =>
    splits.find(s => s.billId === billId && s.housemateId === housemateId)
  const due = (housemateId: number) => dues.find(d => d.housemateId === housemateId)?.amountDueCents ?? 0

  // Days home only matter on bills split by them. When every such bill agrees for a housemate it is
  // said once beside their name; otherwise beside each share.
  const daysHome = (billId: number, housemateId: number) => {
    const present = share(billId, housemateId)?.daysPresent
    if (present == null) return null
    const bill = confirmed.find(r => r.bill.id === billId)?.bill
    const period = bill?.usageStart && bill.usageEnd ? inclusiveDays(bill.usageStart, bill.usageEnd) : null
    return { short: `${present} d`, long: period ? `${present} of ${period} days home` : `${present} days home` }
  }
  const people = housemates.map(h => {
    const all = confirmed.flatMap(r => daysHome(r.bill.id, h.id) ?? [])
    const same = new Set(all.map(d => d.long)).size === 1 ? all[0] : null
    const first = h.name.split(' ')[0]
    return { ...h, label: h.id === meId ? `${first} (you)` : first, days: same, varies: !same && all.length > 0 }
  })

  const cell = (row: (typeof confirmed)[number], housemateId: number) => {
    const s = share(row.bill.id, housemateId)
    if (!s || (isPersonalUtility(row.utility) && s.amountCents === 0)) return null
    return formatCents(s.amountCents)
  }

  const personalBadge = <Badge variant="personal">Personal</Badge>

  return (
    <section className="stack" aria-label="Splits">
      <div className="between only-m px-1 pt-1">
        <h2 className="t-card">Splits</h2>
        <span className="t-cap c-2">{note}</span>
      </div>
      <div className="glass card flush only-d">
        <div className="card-h">
          <h2 className="t-card">Splits</h2>
          <span className="t-cap c-2">{note}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr className="align-top">
                <th scope="col">Bill</th>
                <th scope="col" className="r">Amount</th>
                {people.map(h => (
                  <th key={h.id} scope="col" className="r w-[118px]">
                    {h.label}
                    {h.days && <span className="c-2 t-cap mt-0.5 block normal-case tracking-normal">{h.days.short}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {confirmed.map(row => (
                <tr key={row.bill.id}>
                  <td>
                    <div className="hstack">
                      <IconSquare name={row.utility.name} />
                      <span className="t-strong">{row.utility.name}</span>
                      {isPersonalUtility(row.utility) && personalBadge}
                    </div>
                  </td>
                  <td className="r">
                    <span className="money">{formatCents(row.bill.amountCents)}</span>
                    {insideBill.has(row.bill.id) && (
                      <div className="t-cap c-3">
                        shared {formatCents(row.bill.amountCents - (insideBill.get(row.bill.id) ?? 0))} after{' '}
                        charging
                      </div>
                    )}
                  </td>
                  {people.map(h => {
                    const amount = cell(row, h.id)
                    return (
                      <td key={h.id} className={amount ? 'r' : 'r c-3'}>
                        {amount ?? '—'}
                        {h.varies && daysHome(row.bill.id, h.id) && (
                          <div className="t-cap c-3">{daysHome(row.bill.id, h.id)?.short}</div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr className="total">
                <td>Total</td>
                <td className="r">{formatCents(total)}</td>
                {people.map(h => (
                  <td key={h.id} className={h.id === meId ? 'r c-accent font-bold' : 'r'}>{formatCents(due(h.id))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="stack only-m">
        {people.map(h => (
          <details key={h.id} className="glass group" open={h.id === meId}>
            <summary className="hstack cursor-pointer list-none rounded-[inherit] p-4 [&::-webkit-details-marker]:hidden">
              <Avatar name={h.name} me={h.id === meId} />
              <div className="min-w-0 flex-1">
                <div className="t-strong truncate">{h.label}</div>
                {h.days && <div className="t-cap c-2">{h.days.long}</div>}
              </div>
              <span className="money lg">{formatCents(due(h.id))}</span>
              <ChevronDown className="ic s16 c-3 group-open:rotate-180" />
            </summary>
            <div className="border-t border-border-subtle px-4 pb-3 pt-1">
              {confirmed.map(row => {
                const amount = cell(row, h.id)
                if (!amount) return null
                return (
                  <div key={row.bill.id} className="between py-2">
                    <span className="c-2">
                      {row.utility.name}
                      {h.varies && daysHome(row.bill.id, h.id) && (
                        <span className="t-cap c-3 block">{daysHome(row.bill.id, h.id)?.long}</span>
                      )}
                    </span>
                    <span className="money">{amount}</span>
                  </div>
                )
              })}
            </div>
          </details>
        ))}
      </div>
      <p className="t-cap c-2 px-1">{explain(data)}</p>
    </section>
  )
}

/** How the dues relate to the household total, in plain words. */
function explain({ billRows, dues }: Breakdown): string {
  const { metered, hosts, onTop, onTopCents } = chargingBreakdown(billRows)
  const duesTotal = dues.reduce((a, d) => a + d.amountDueCents, 0)
  // Shares are rounded up, so dues can come to a few cents more than the bills.
  const roundedUp = duesTotal - cycleTotalCents(billRows) - onTopCents
  const lines: string[] = []
  if (metered.length > 0) {
    lines.push(
      `${joinNames(metered)} ${metered.length > 1 ? 'are' : 'is'} metered inside ${joinNames(hosts)}: ` +
        'that part is taken out of the shared amount and billed to its owner.',
    )
  }
  if (onTop.length > 0) {
    lines.push(`${joinNames(onTop)} ${onTop.length > 1 ? 'are' : 'is'} billed to the owner on top of the household total.`)
  }
  if (roundedUp > 0) {
    const extra = roundedUp < 100 ? `${roundedUp}¢` : formatCents(roundedUp)
    lines.push(`The dues come to ${extra} extra because each share is rounded up to the cent, so equal shares stay equal.`)
  } else if (onTop.length === 0 && duesTotal > 0) {
    lines.push('The dues add up to the household total.')
  }
  return lines.join(' ')
}

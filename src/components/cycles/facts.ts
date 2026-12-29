import { isPersonalUtility } from '@/lib/cycle-total'
import { hostBills, inclusiveDays } from '@/lib/split/engine'
import { monthToRange } from '@/lib/usage-period'

type BillRow = {
  bill: {
    id: number
    utilityId: number
    amountCents: number
    status: 'draft' | 'confirmed'
    usageStart: string | null
    usageEnd: string | null
    splitOverride: 'even' | 'person_day' | null
  }
  utility: {
    name: string
    splitMethod: 'even' | 'person_day'
    ownerId: number | null
    deductFromUtilityId: number | null
  }
}

/** Personal bill id → id of the shared bill the engine takes it out of. Drafts are not split, so they are left out. */
export function chargingHosts(rows: BillRow[]): Map<number, number> {
  return hostBills(
    rows
      .filter(r => r.bill.status === 'confirmed')
      .map(({ bill, utility }) => ({
        ...bill, ownerId: utility.ownerId, deductFromUtilityId: utility.deductFromUtilityId,
      })),
  )
}

export function chargingBreakdown(rows: BillRow[]) {
  const hostIds = chargingHosts(rows)
  const insideBill = new Map<number, number>()
  const metered: string[] = []
  const hosts = new Set<string>()
  const onTop: string[] = []
  let onTopCents = 0
  for (const { bill, utility } of rows) {
    if (bill.status !== 'confirmed' || !isPersonalUtility(utility)) continue
    const host = rows.find(r => r.bill.id === hostIds.get(bill.id))
    if (!host) {
      onTop.push(utility.name)
      onTopCents += bill.amountCents
      continue
    }
    insideBill.set(host.bill.id, (insideBill.get(host.bill.id) ?? 0) + bill.amountCents)
    metered.push(utility.name)
    hosts.add(host.utility.name)
  }
  return { insideBill, metered: metered.sort(), hosts: [...hosts], onTop: onTop.sort(), onTopCents }
}

export function billsMissingUsage(rows: BillRow[]) {
  return rows.filter(
    ({ bill, utility }) =>
      bill.status === 'confirmed' &&
      (bill.splitOverride ?? utility.splitMethod) === 'person_day' &&
      !isPersonalUtility(utility) &&
      (!bill.usageStart || !bill.usageEnd),
  )
}

export function awayDaysInMonth(
  absences: { housemateId: number; startDate: string; endDate: string }[],
  month: string,
): Map<number, number> {
  const { start, end } = monthToRange(month)
  const days = new Map<number, Set<number>>()
  for (const a of absences) {
    const from = a.startDate > start ? a.startDate : start
    const to = a.endDate < end ? a.endDate : end
    if (from > to) continue
    const set = days.get(a.housemateId) ?? new Set<number>()
    const first = Number(from.slice(8))
    for (let i = 0; i < inclusiveDays(from, to); i++) set.add(first + i)
    days.set(a.housemateId, set)
  }
  return new Map([...days].map(([id, set]) => [id, set.size]))
}

export function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

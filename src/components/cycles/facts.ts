// What the cycle screens say about a cycle's bills. Read only: the split engine does the money.
import { isPersonalUtility } from '@/lib/cycle-total'
import { labelToMonth } from '@/lib/cycle-month'
import { formatMonth } from '@/lib/dates'
import { inclusiveDays } from '@/lib/split/engine'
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

/** A single-month label spelled out, e.g. 'Dec 2026' → 'December 2026'. Ranges stay as written. */
export function cycleName(label: string): string {
  const month = /^[A-Za-z]+\.? \d{4}$/.test(label.trim()) ? labelToMonth(label) : null
  return month ? formatMonth(month) : label
}

/** 'December' for a single-month cycle, the whole label otherwise. */
export function cycleShortName(label: string): string {
  const name = cycleName(label)
  return name === label && !/^[A-Za-z]+ \d{4}$/.test(name) ? name : name.split(' ')[0]
}

/**
 * Where personal (owner-pays) bills sit relative to the household total. A bill metered inside a
 * shared utility is already part of that total; one with no such bill in the cycle comes on top.
 * Mirrors the engine's choice of the largest shared bill to take it out of.
 */
export function chargingBreakdown(rows: BillRow[]) {
  const confirmed = rows.filter(r => r.bill.status === 'confirmed')
  /** billId of a shared bill → cents of personal bills inside it */
  const insideBill = new Map<number, number>()
  const metered: string[] = []
  const hosts = new Set<string>()
  const onTop: string[] = []
  let onTopCents = 0
  for (const { bill, utility } of confirmed.filter(r => isPersonalUtility(r.utility))) {
    const targets = confirmed.filter(
      r => r.bill.utilityId === utility.deductFromUtilityId && !isPersonalUtility(r.utility),
    )
    if (targets.length === 0) {
      onTop.push(utility.name)
      onTopCents += bill.amountCents
      continue
    }
    const host = targets.reduce((a, b) => (b.bill.amountCents > a.bill.amountCents ? b : a))
    insideBill.set(host.bill.id, (insideBill.get(host.bill.id) ?? 0) + bill.amountCents)
    metered.push(utility.name)
    hosts.add(host.utility.name)
  }
  return { insideBill, metered: metered.sort(), hosts: [...hosts], onTop: onTop.sort(), onTopCents }
}

/** Bills that make finalize refuse: split by days home, but with no dates to count. */
export function billsMissingUsage(rows: BillRow[]) {
  return rows.filter(
    ({ bill, utility }) =>
      bill.status === 'confirmed' &&
      (bill.splitOverride ?? utility.splitMethod) === 'person_day' &&
      !isPersonalUtility(utility) &&
      (!bill.usageStart || !bill.usageEnd),
  )
}

/** Days each housemate is logged away within `month` ('YYYY-MM'). Overlapping entries count once. */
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

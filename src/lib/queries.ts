import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '@/db'
import { absences, billCycles, bills, housemates, splits, payments, utilities } from '@/db/schema'
import { computeCycleSplits, type EngineBill } from '@/lib/split/engine'
import { freezeSkipReason, withDerivedUsage } from '@/lib/imported-cycles'
import { shapeUtilityTrends } from '@/lib/trends'
import { cycleTotalCents } from '@/lib/cycle-total'
import { summarizePayments, type CollectionSummary } from '@/lib/collection'
import { frozenCycleMembers } from '@/lib/household'

export async function listHousemates() {
  return db.select().from(housemates).where(eq(housemates.isActive, true)).orderBy(housemates.id)
}
/** Removed housemates too, for naming the people in past cycles and on utilities. */
export async function listAllHousemates() {
  return db.select().from(housemates).orderBy(housemates.id)
}
export async function listUtilities() {
  return db.select().from(utilities).orderBy(utilities.id)
}
export async function listCycles() {
  return db.select().from(billCycles).orderBy(desc(billCycles.cycleNumber))
}
export async function getOpenCycle() {
  const rows = await db.select().from(billCycles).where(eq(billCycles.status, 'open')).orderBy(desc(billCycles.cycleNumber))
  return rows[0] ?? null
}
export async function listBills(cycleId?: number) {
  const q = db.select({ bill: bills, utility: utilities }).from(bills)
    .innerJoin(utilities, eq(bills.utilityId, utilities.id))
  const rows = cycleId ? await q.where(eq(bills.cycleId, cycleId)) : await q
  return rows.sort((a, b) => b.bill.id - a.bill.id)
}
/** Personal utilities with a bill in an open cycle, drafts included. Takes a transaction so a removal can check inside it. */
export async function listOpenPersonalBills(executor: Pick<typeof db, 'select'> = db) {
  const rows = await executor.select({ ownerId: utilities.ownerId, cycleLabel: billCycles.label }).from(bills)
    .innerJoin(utilities, eq(bills.utilityId, utilities.id))
    .innerJoin(billCycles, eq(bills.cycleId, billCycles.id))
    .where(and(eq(billCycles.status, 'open'), isNotNull(utilities.ownerId)))
  return rows.flatMap(r => (r.ownerId == null ? [] : [{ ownerId: r.ownerId, cycleLabel: r.cycleLabel }]))
}
export async function listAbsences() {
  return db.select({ absence: absences, housemate: housemates }).from(absences)
    .innerJoin(housemates, eq(absences.housemateId, housemates.id))
    .orderBy(desc(absences.startDate))
}
/**
 * Imported cycles nobody has frozen yet: closed, with bills, but no stored splits or payments.
 * They are re-estimated from today's housemates each time they are shown.
 */
export async function listUnfrozenImportedCycles() {
  const [cycles, billRows, splitRows, paymentRows] = await Promise.all([
    db.select().from(billCycles).orderBy(billCycles.cycleNumber),
    db.select({ id: bills.id, cycleId: bills.cycleId, status: bills.status }).from(bills),
    db.selectDistinct({ billId: splits.billId }).from(splits),
    db.selectDistinct({ cycleId: payments.cycleId }).from(payments),
  ])
  const billsWithSplits = new Set(splitRows.map(s => s.billId))
  const cyclesWithPayments = new Set(paymentRows.map(p => p.cycleId))
  return cycles.filter(cycle => {
    const own = billRows.filter(b => b.cycleId === cycle.id)
    return freezeSkipReason({
      status: cycle.status,
      hasConfirmedBills: own.some(b => b.status === 'confirmed'),
      hasStoredRows: cyclesWithPayments.has(cycle.id) || own.some(b => billsWithSplits.has(b.id)),
    }) === null
  })
}
export async function getCycle(cycleId: number) {
  const rows = await db.select().from(billCycles).where(eq(billCycles.id, cycleId))
  return rows[0] ?? null
}
export async function getBill(billId: number) {
  const rows = await db.select({ bill: bills, utility: utilities }).from(bills)
    .innerJoin(utilities, eq(bills.utilityId, utilities.id))
    .where(eq(bills.id, billId))
  return rows[0] ?? null
}
export async function listSplits(billIds: number[]) {
  if (billIds.length === 0) return []
  return db.select().from(splits).where(inArray(splits.billId, billIds))
}
export async function listPayments(cycleId: number) {
  return db.select().from(payments).where(eq(payments.cycleId, cycleId)).orderBy(payments.housemateId)
}

export async function listCycleCollections(): Promise<Map<number, CollectionSummary>> {
  const rows = await db.select().from(payments)
  const byCycle = new Map<number, typeof rows>()
  for (const row of rows) {
    const list = byCycle.get(row.cycleId)
    if (list) list.push(row)
    else byCycle.set(row.cycleId, [row])
  }
  return new Map([...byCycle].map(([cycleId, list]) => [cycleId, summarizePayments(list)]))
}

export async function getCycleTotals() {
  const [cycles, rows] = await Promise.all([
    db.select().from(billCycles).orderBy(billCycles.cycleNumber),
    listBills(),
  ])
  return cycles.map(c => ({
    cycleId: c.id, cycleNumber: c.cycleNumber, label: c.label, status: c.status,
    totalCents: cycleTotalCents(rows.filter(r => r.bill.cycleId === c.id)),
  }))
}

export async function getCycleBreakdown(cycleId: number) {
  const cycle = await getCycle(cycleId)
  if (!cycle) return null
  const billRows = await listBills(cycleId)
  const mates = await listHousemates()
  const ebs: EngineBill[] = billRows
    .filter(r => r.bill.status === 'confirmed')
    .map(r => ({
      id: r.bill.id, utilityId: r.bill.utilityId, amountCents: r.bill.amountCents,
      usageStart: r.bill.usageStart, usageEnd: r.bill.usageEnd,
      splitMethod: r.bill.splitOverride ?? r.utility.splitMethod,
      ownerId: r.utility.ownerId, deductFromUtilityId: r.utility.deductFromUtilityId,
    }))

  if (cycle.status === 'open') {
    const allAbsences = await db.select().from(absences)
    const preview = computeCycleSplits(ebs, mates, allAbsences.map(a => ({
      housemateId: a.housemateId, startDate: a.startDate, endDate: a.endDate,
    })))
    return {
      cycle, billRows, housemates: mates, splits: preview.splits, dues: preview.dues,
      payments: [], frozen: false as const, estimated: false as const,
    }
  }

  const frozenSplits = await listSplits(billRows.map(r => r.bill.id))
  const pay = await listPayments(cycleId)
  if (frozenSplits.length > 0 || pay.length > 0) {
    return {
      cycle, billRows, housemates: frozenCycleMembers(await listAllHousemates(), [...pay, ...frozenSplits]),
      splits: frozenSplits.map(s => ({ billId: s.billId, housemateId: s.housemateId, daysPresent: s.daysPresent, amountCents: s.amountCents })),
      dues: pay.map(p => ({ housemateId: p.housemateId, amountDueCents: p.amountDueCents })),
      payments: pay, frozen: true as const, estimated: false as const,
    }
  }

  // Imported historical cycle: no stored splits/payments at all. Live-compute
  // dues like the open path, deriving missing usage dates from each bill's
  // free-text usage period.
  const billTextById = new Map(billRows.map(r => [r.bill.id, r.bill.usagePeriodText]))
  const estimatedEbs = withDerivedUsage(ebs, billTextById, cycle.label)
  const allAbsences = await db.select().from(absences)
  const estimate = computeCycleSplits(estimatedEbs, mates, allAbsences.map(a => ({
    housemateId: a.housemateId, startDate: a.startDate, endDate: a.endDate,
  })))
  return {
    cycle, billRows, housemates: mates, splits: estimate.splits, dues: estimate.dues,
    payments: [], frozen: false as const, estimated: true as const,
  }
}

export async function getUtilityTrends(limit = 12) {
  const [cycles, rows] = await Promise.all([listCycles(), listBills()])
  return shapeUtilityTrends(
    cycles.map(c => ({ id: c.id, cycleNumber: c.cycleNumber, label: c.label })),
    rows.map(r => ({
      cycleId: r.bill.cycleId,
      utilityName: r.utility.name,
      amountCents: r.bill.amountCents,
      status: r.bill.status,
      ownerId: r.utility.ownerId,
    })),
    limit,
  )
}

/** What the sidebar shows on every page: the open cycle, its bill count, and how many cycles still need settling. */
export async function getShellSummary() {
  const cycles = await listCycles()
  const open = cycles.find(c => c.status === 'open') ?? null
  return {
    open,
    billCount: open ? (await listBills(open.id)).length : 0,
    toSettle: cycles.filter(c => c.status === 'finalized' || c.status === 'requested').length,
  }
}

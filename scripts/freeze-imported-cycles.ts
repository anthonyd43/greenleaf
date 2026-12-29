// One-time (idempotent) data fix: imported cycles have bills but no stored splits or payments,
// so the app re-estimates them from today's housemates every time they are shown. Inviting or
// removing a housemate would therefore change what those past cycles say.
//
// This stores each imported cycle's splits and payments exactly as the app estimates them now
// (today's active housemates and absences), which freezes them like a cycle finalized in the
// app. Run it BEFORE the household changes.
//
// It only prints what it would store unless it is given --write:
//   npm run freeze:imported              preview
//   npm run freeze:imported -- --write   store
//
// Cycles that are open, already have stored rows, or have no confirmed bills are left alone,
// so running it again does nothing. Payment marks follow the cycle's status (a settled cycle is
// stored as paid by everyone), so no cycle changes status.
import { eq, inArray } from 'drizzle-orm'
import { db } from '../src/db'
import { absences, billCycles, bills, housemates, payments, splits, utilities } from '../src/db/schema'
import { freezeSkipReason, PAYMENT_MARKS, withDerivedUsage } from '../src/lib/imported-cycles'
import { formatCents } from '../src/lib/money'
import { computeCycleSplits, type EngineBill } from '../src/lib/split/engine'

const write = process.argv.includes('--write')

function databaseName(): string {
  try {
    const url = new URL(process.env.DATABASE_URL ?? '')
    return `${url.hostname}${url.pathname}`
  } catch {
    return 'unknown (DATABASE_URL is not a URL)'
  }
}

async function main() {
  console.log(`database: ${databaseName()}`)
  console.log(write ? 'mode: WRITE' : 'mode: preview (nothing is stored; add --write to store)')

  const [cycles, billRows, splitRows, paymentRows, mates, absenceRows] = await Promise.all([
    db.select().from(billCycles).orderBy(billCycles.cycleNumber),
    db.select({ bill: bills, utility: utilities }).from(bills).innerJoin(utilities, eq(bills.utilityId, utilities.id)),
    db.select({ billId: splits.billId }).from(splits),
    db.select({ cycleId: payments.cycleId }).from(payments),
    db.select().from(housemates).where(eq(housemates.isActive, true)).orderBy(housemates.id),
    db.select().from(absences),
  ])
  if (mates.length === 0) throw new Error('no active housemates: nobody to split between')
  console.log(`housemates: ${mates.map(h => h.name).join(', ')}\n`)

  const billsWithSplits = new Set(splitRows.map(s => s.billId))
  const cyclesWithPayments = new Set(paymentRows.map(p => p.cycleId))
  const activeIds = new Set(mates.map(h => h.id))
  const nameOf = new Map(mates.map(h => [h.id, h.name.split(' ')[0]]))

  const toStore: { cycleId: number; splits: (typeof splits.$inferInsert)[]; payments: (typeof payments.$inferInsert)[] }[] = []
  let refused = 0

  for (const cycle of cycles) {
    const rows = billRows.filter(r => r.bill.cycleId === cycle.id)
    const confirmed = rows.filter(r => r.bill.status === 'confirmed')
    const skip = freezeSkipReason({
      status: cycle.status,
      hasConfirmedBills: confirmed.length > 0,
      hasStoredRows: cyclesWithPayments.has(cycle.id) || rows.some(r => billsWithSplits.has(r.bill.id)),
    })
    if (skip || cycle.status === 'open') {
      console.log(`skip    ${cycle.label}: ${skip}`)
      continue
    }

    // A personal bill is owed by its owner alone; without them it would be owed by nobody.
    const orphan = confirmed.find(r => r.utility.ownerId != null && !activeIds.has(r.utility.ownerId))
    if (orphan) {
      console.log(`REFUSED ${cycle.label}: ${orphan.utility.name} belongs to someone who is not an active housemate`)
      refused++
      continue
    }

    const engineBills: EngineBill[] = confirmed.map(r => ({
      id: r.bill.id, utilityId: r.bill.utilityId, amountCents: r.bill.amountCents,
      usageStart: r.bill.usageStart, usageEnd: r.bill.usageEnd,
      splitMethod: r.bill.splitOverride ?? r.utility.splitMethod,
      ownerId: r.utility.ownerId, deductFromUtilityId: r.utility.deductFromUtilityId,
    }))
    const usageText = new Map(confirmed.map(r => [r.bill.id, r.bill.usagePeriodText]))
    const { splits: computed, dues } = computeCycleSplits(
      withDerivedUsage(engineBills, usageText, cycle.label), mates, absenceRows,
    )

    const marks = PAYMENT_MARKS[cycle.status]
    const mark = marks.paid ? 'paid' : marks.venmoRequested ? 'requested' : 'unpaid'
    const shares = dues.map(d => `${nameOf.get(d.housemateId)} ${formatCents(d.amountDueCents)}`).join(', ')
    console.log(`freeze  ${cycle.label} (${cycle.status}, ${confirmed.length} bills, all ${mark}): ${shares}`)

    toStore.push({
      cycleId: cycle.id,
      splits: computed,
      payments: dues.map(d => ({ cycleId: cycle.id, housemateId: d.housemateId, amountDueCents: d.amountDueCents, ...marks })),
    })
  }

  console.log()
  if (toStore.length === 0) {
    console.log(refused > 0 ? `nothing stored; ${refused} cycle(s) refused` : 'nothing to freeze')
  } else if (!write) {
    console.log(`preview only: ${toStore.length} cycle(s) would be frozen. Re-run with --write to store them.`)
  } else {
    await db.transaction(async tx => {
      // Lock the cycles and look again, so two runs at once cannot both store the same cycle.
      const ids = toStore.map(c => c.cycleId)
      await tx.select({ id: billCycles.id }).from(billCycles).where(inArray(billCycles.id, ids)).for('update')
      const already = await tx.select({ cycleId: payments.cycleId }).from(payments).where(inArray(payments.cycleId, ids))
      if (already.length > 0) throw new Error('another run stored these cycles first; nothing written')
      for (const cycle of toStore) {
        await tx.insert(splits).values(cycle.splits)
        await tx.insert(payments).values(cycle.payments)
      }
    })
    console.log(`stored ${toStore.length} cycle(s)`)
  }
  process.exit(refused > 0 ? 1 : 0)
}
main().catch(error => {
  console.error(error)
  process.exit(1)
})

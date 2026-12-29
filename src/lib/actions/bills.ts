'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { billCycles, bills, utilities } from '@/db/schema'
import { parseAmountToCents } from '@/lib/money'
import { monthToLabel } from '@/lib/cycle-month'
import { FIXED_BILL_NOTE, fixedBillsDue } from '@/lib/fixed-bills'
import { isRetiredUtility } from '@/lib/household'
import { listHousemates } from '@/lib/queries'
import { monthToRange } from '@/lib/usage-period'
import { requireUser } from './guard'

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined))

const monthStr = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

const billSchema = z.object({
  utilityId: z.coerce.number().int().positive(),
  cycleId: z.coerce.number().int().positive(),
  amount: z.string().min(1),
  paymentDate: dateStr,
  usageMonth: monthStr.optional().or(z.literal('').transform(() => undefined)),
  usageStart: dateStr,
  usageEnd: dateStr,
  usagePeriodText: z.string().optional(),
  notes: z.string().optional(),
  splitOverride: z.enum(['even']).optional().or(z.literal('').transform(() => undefined)),
})

/** When usageMonth is present, it overrides usageStart/usageEnd with the month's calendar range. */
function resolveUsagePeriod(data: z.infer<typeof billSchema>): { usageStart?: string; usageEnd?: string } {
  if (data.usageMonth) {
    try {
      const { start, end } = monthToRange(data.usageMonth)
      return { usageStart: start, usageEnd: end }
    } catch {
      throw new Error('invalid usage month')
    }
  }
  return { usageStart: data.usageStart, usageEnd: data.usageEnd }
}

async function assertCycleOpen(cycleId: number) {
  const rows = await db.select().from(billCycles).where(eq(billCycles.id, cycleId))
  if (!rows[0]) throw new Error('cycle not found')
  if (rows[0].status !== 'open') throw new Error('cycle is not open — reopen it first')
}

/** A personal utility whose owner has been removed has nobody to bill. */
async function assertUtilityBillable(utilityId: number) {
  const [utility] = await db.select().from(utilities).where(eq(utilities.id, utilityId))
  if (!utility) throw new Error('utility not found')
  const activeIds = new Set((await listHousemates()).map(h => h.id))
  if (isRetiredUtility(utility, activeIds)) throw new Error('this utility belongs to a housemate who has been removed')
}

export async function createCycle(formData: FormData) {
  await requireUser()
  // A cycle is one calendar month; its label is generated so every label parses the same way.
  const month = monthStr.parse(formData.get('month'))
  const label = monthToLabel(month)
  const [existing, allUtilities, allBills, mates] = await Promise.all([
    db.select().from(billCycles),
    db.select().from(utilities),
    db.select({ utilityId: bills.utilityId, cycleId: bills.cycleId }).from(bills),
    listHousemates(),
  ])
  const activeIds = new Set(mates.map(h => h.id))
  const billable = allUtilities.filter(u => !isRetiredUtility(u, activeIds))
  const next = Math.max(0, ...existing.map(c => c.cycleNumber)) + 1
  // Utilities with a fixed amount get their bill added here, so it does not have to be typed in.
  const due = fixedBillsDue(billable, allBills, existing, { cycleNumber: next, month })
  await db.transaction(async tx => {
    const [cycle] = await tx.insert(billCycles).values({ cycleNumber: next, label }).returning({ id: billCycles.id })
    if (due.length > 0) {
      await tx.insert(bills).values(due.map(b => ({
        cycleId: cycle.id, utilityId: b.utilityId, amountCents: b.amountCents,
        usageStart: b.usageStart, usageEnd: b.usageEnd, notes: FIXED_BILL_NOTE,
      })))
    }
  })
  revalidatePath('/bills'); revalidatePath('/')
}

export async function createBill(formData: FormData) {
  await requireUser()
  const data = billSchema.parse(Object.fromEntries(formData))
  await assertCycleOpen(data.cycleId)
  await assertUtilityBillable(data.utilityId)
  const { usageStart, usageEnd } = resolveUsagePeriod(data)
  await db.insert(bills).values({
    utilityId: data.utilityId, cycleId: data.cycleId,
    amountCents: parseAmountToCents(data.amount),
    paymentDate: data.paymentDate ?? null,
    usageStart: usageStart ?? null, usageEnd: usageEnd ?? null,
    usagePeriodText: data.usagePeriodText || null, notes: data.notes || null,
    splitOverride: data.splitOverride ?? null,
  })
  revalidatePath('/bills'); revalidatePath('/')
}

export async function updateBill(formData: FormData) {
  await requireUser()
  const id = z.coerce.number().int().positive().parse(formData.get('id'))
  const data = billSchema.parse(Object.fromEntries(formData))
  const row = (await db.select().from(bills).where(eq(bills.id, id)))[0]
  if (!row) throw new Error('bill not found')
  // Authorize against the bill's own stored cycle, not the form-supplied cycleId — a client
  // could otherwise pair a finalized cycle's billId with an unrelated open cycleId and slip past
  // this guard while mutating a bill whose splits/payments are already frozen.
  await assertCycleOpen(row.cycleId)
  if (data.utilityId !== row.utilityId) await assertUtilityBillable(data.utilityId)
  const { usageStart, usageEnd } = resolveUsagePeriod(data)
  await db.update(bills).set({
    utilityId: data.utilityId, amountCents: parseAmountToCents(data.amount),
    paymentDate: data.paymentDate ?? null,
    usageStart: usageStart ?? null, usageEnd: usageEnd ?? null,
    usagePeriodText: data.usagePeriodText || null, notes: data.notes || null,
    splitOverride: data.splitOverride ?? null,
  }).where(eq(bills.id, id))
  revalidatePath('/bills'); revalidatePath('/')
  redirect('/bills')
}

export async function deleteBill(formData: FormData) {
  await requireUser()
  const id = z.coerce.number().int().positive().parse(formData.get('id'))
  const row = (await db.select().from(bills).where(eq(bills.id, id)))[0]
  if (!row) return
  await assertCycleOpen(row.cycleId)
  await db.delete(bills).where(eq(bills.id, id))
  revalidatePath('/bills'); revalidatePath('/')
}

export async function confirmBill(formData: FormData) {
  await requireUser()
  const id = z.coerce.number().int().positive().parse(formData.get('id'))
  const row = (await db.select().from(bills).where(eq(bills.id, id)))[0]
  if (!row) return
  await assertCycleOpen(row.cycleId)
  await db.update(bills).set({ status: 'confirmed' }).where(eq(bills.id, id))
  revalidatePath('/bills'); revalidatePath('/')
}

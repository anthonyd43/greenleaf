'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { housemates, utilities } from '@/db/schema'
import type { ActionResult } from '@/lib/action-result'
import { MAX_INTERVAL_MONTHS } from '@/lib/fixed-bills'
import { removalBlock, resolveInvite, type RemovalBlock } from '@/lib/household'
import { parseAmountToCents } from '@/lib/money'
import { listAllHousemates, listOpenPersonalBills } from '@/lib/queries'
import { requireUser } from './guard'

const housemateFields = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  venmoUsername: z.string().trim().transform(v => v.replace(/^@/, '')).optional(),
})

const housemateUpdate = housemateFields.extend({ id: z.coerce.number().int().positive() })

export async function updateHousemate(formData: FormData) {
  await requireUser()
  const d = housemateUpdate.parse(Object.fromEntries(formData))
  await db.update(housemates).set({
    name: d.name, email: d.email, venmoUsername: d.venmoUsername || null,
  }).where(eq(housemates.id, d.id))
  revalidatePath('/settings')
}

export async function inviteHousemate(formData: FormData): Promise<ActionResult> {
  await requireUser()
  const parsed = housemateFields.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const { name, email } = parsed.data
  const venmoUsername = parsed.data.venmoUsername || null
  const taken: ActionResult = { ok: false, error: `${email} is already in the household.` }

  const outcome = resolveInvite(email, await listAllHousemates())
  if (outcome.kind === 'already-member') return taken
  if (outcome.kind === 'reactivate') {
    await db.update(housemates).set({ isActive: true, name, venmoUsername }).where(eq(housemates.id, outcome.id))
  } else {
    const inserted = await db.insert(housemates).values({ name, email, venmoUsername })
      .onConflictDoNothing({ target: housemates.email })
      .returning({ id: housemates.id })
    if (inserted.length === 0) return taken
  }
  // Membership changes the open cycle's split, so every page is out of date.
  revalidatePath('/', 'layout')
  return { ok: true }
}

const REMOVAL_REFUSED: Record<RemovalBlock, string> = {
  self: 'You cannot remove yourself.',
  last: 'The household needs at least one housemate.',
  'personal-bill-open': 'Finalize the cycle or delete their personal bill before removing this housemate.',
}

/** Deactivates rather than deletes: past cycles point at the row. */
export async function removeHousemate(formData: FormData) {
  const { housemateId } = await requireUser()
  const id = z.coerce.number().int().positive().parse(formData.get('id'))
  await db.transaction(async tx => {
    // Locked so two people removing each other cannot leave the household empty.
    const active = await tx.select({ id: housemates.id }).from(housemates).where(eq(housemates.isActive, true)).for('update')
    const activeIds = active.map(h => h.id)
    if (!activeIds.includes(id)) return
    const block = removalBlock({
      targetId: id,
      viewerId: housemateId,
      activeIds,
      ownersBilledInOpenCycles: (await listOpenPersonalBills(tx)).map(b => b.ownerId),
    })
    if (block) throw new Error(REMOVAL_REFUSED[block])
    await tx.update(housemates).set({ isActive: false }).where(eq(housemates.id, id))
  })
  revalidatePath('/', 'layout')
}

const utilitySchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1),
  splitMethod: z.enum(['even', 'person_day']),
  // Blank = the amount varies and bills are typed in.
  fixedAmount: z.string().trim(),
  intervalMonths: z.coerce.number().int().min(1).max(MAX_INTERVAL_MONTHS),
  // Rendered as a link, so only web addresses are accepted.
  portalUrl: z.string().trim().refine(v => v === '' || /^https?:\/\//i.test(v), 'portal must be an http(s) address'),
})

/**
 * Edits a utility. Bills already entered keep their amounts: a fixed amount only
 * decides what is added to cycles started from now on.
 */
export async function updateUtility(formData: FormData) {
  await requireUser()
  const d = utilitySchema.parse(Object.fromEntries(formData))
  const fixedAmountCents = d.fixedAmount === '' ? null : parseAmountToCents(d.fixedAmount)
  if (fixedAmountCents != null && fixedAmountCents <= 0) throw new Error('fixed amount must be more than zero')
  const clash = await db.select({ id: utilities.id }).from(utilities)
    .where(and(eq(utilities.name, d.name), ne(utilities.id, d.id)))
  if (clash.length > 0) throw new Error(`another utility is already called "${d.name}"`)
  await db.update(utilities).set({
    name: d.name, splitMethod: d.splitMethod, fixedAmountCents,
    intervalMonths: d.intervalMonths, portalUrl: d.portalUrl || null,
  }).where(eq(utilities.id, d.id))
  revalidatePath('/settings'); revalidatePath('/bills'); revalidatePath('/')
}

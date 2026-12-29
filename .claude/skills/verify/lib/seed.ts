// Seeds the THROWAWAY verification database with invented data and mints test sessions.
//
// Do not run this file from here. `greenleaf-verify up` / `reset` copies it to
// <app dir>/node_modules/.greenleaf-verify/seed.ts and runs it there, so the relative
// imports below resolve against the checkout being verified (the main checkout or a worktree).
//
// It refuses any database that is not a local greenleaf_verify_* one.
import { writeFileSync } from 'node:fs'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { encode } from 'next-auth/jwt'
import postgres from 'postgres'
import * as s from '../../src/db/schema'
import { monthToLabel } from '../../src/lib/cycle-month'
import { computeCycleSplits, type EngineBill } from '../../src/lib/split/engine'

const url = process.env.DATABASE_URL ?? ''
if (!/@127\.0\.0\.1:\d+\/greenleaf_verify_[a-z0-9_]+$/.test(url)) {
  throw new Error('refusing to seed: DATABASE_URL is not a local greenleaf_verify_* database')
}
const secret = process.env.AUTH_SECRET
const cookiesFile = process.env.VERIFY_COOKIES_FILE
if (!secret || !cookiesFile) throw new Error('AUTH_SECRET and VERIFY_COOKIES_FILE are required')

const client = postgres(url, { max: 1 })
const db = drizzle(client)

type Mark = 'paid' | 'requested' | 'unpaid'
const cents = (dollars: number) => Math.round(dollars * 100)
const pad = (n: number) => String(n).padStart(2, '0')

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
function lastDay(month: string): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

// Seven cycles ending at the current month, so "days left", the open cycle and the trend
// chart never go stale. Order of amounts: Electricity, Water, Internet, Gas, Garbage,
// Maya's Charging, Leo's Charging.
const now = new Date()
const thisMonth = process.env.VERIFY_MONTH ?? `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
const AMOUNTS = [
  [201.4, 99.2, 70, 31.1, 38.4, 27.3, 20.05],
  [232.75, 104.6, 70, 27.45, 38.4, 30.2, 22.4],
  [241.1, 101.35, 70, 26.9, 38.4, 29.85, 25.6],
  [198.3, 96.4, 70, 33.2, 38.4, 28.1, 21.75],
  [172.6, 90.15, 70, 41.5, 38.4, 26.4, 19.9],
  [163.85, 88.45, 70, 58.2, 38.4, 28.9, 19.75],
  [184.2, 92.1, 70, 46.75, 38.4, 31.6, 24.15],
]
const NAMES = ['Electricity', 'Water', 'Internet', 'Gas', 'Garbage', "Maya's Charging", "Leo's Charging"]
const PAID_DAY = ['22', '15', '03', '19', '08', '22', '22']
const FINALIZED_MARKS: Mark[] = ['unpaid', 'paid', 'requested', 'unpaid']

async function main() {
  await db.execute(sql`truncate payments, splits, absences, bills, bill_cycles, utilities, housemates restart identity cascade`)

  const mates = await db.insert(s.housemates).values([
    { name: 'Maya Okafor', email: 'maya@example.test', venmoUsername: 'maya-okafor' },
    { name: 'Jonah Reyes', email: 'jonah@example.test', venmoUsername: 'jonah-reyes' },
    { name: 'Priya Nair', email: 'priya@example.test', venmoUsername: 'priya-nair' },
    { name: 'Leo Martins', email: 'leo@example.test' },
  ]).returning()
  const [maya, jonah, priya, leo] = mates

  const shared = await db.insert(s.utilities).values([
    { name: 'Electricity', splitMethod: 'person_day', portalUrl: 'https://example.test/power' },
    { name: 'Water', splitMethod: 'person_day', portalUrl: 'https://example.test/water' },
    { name: 'Internet', splitMethod: 'even', fixedAmountCents: 7000, intervalMonths: 1, notes: 'Autopay on the 3rd' },
    { name: 'Gas', splitMethod: 'person_day' },
    { name: 'Garbage', splitMethod: 'even' },
  ]).returning()
  const personal = await db.insert(s.utilities).values([
    { name: "Maya's Charging", splitMethod: 'even', ownerId: maya.id, deductFromUtilityId: shared[0].id },
    { name: "Leo's Charging", splitMethod: 'even', ownerId: leo.id, deductFromUtilityId: shared[0].id },
  ]).returning()
  const utilities = [...shared, ...personal]
  const utility = (name: string) => utilities.find(u => u.name === name)!

  const prev = shiftMonth(thisMonth, -1)
  const older = shiftMonth(thisMonth, -4)
  await db.insert(s.absences).values([
    { housemateId: jonah.id, startDate: `${thisMonth}-12`, endDate: `${thisMonth}-16`, note: 'Work trip' },
    { housemateId: leo.id, startDate: `${thisMonth}-20`, endDate: `${thisMonth}-26`, note: 'Family visit' },
    { housemateId: jonah.id, startDate: `${prev}-10`, endDate: `${prev}-13`, note: 'Conference' },
    { housemateId: priya.id, startDate: `${older}-03`, endDate: `${older}-14`, note: 'Holiday' },
  ])
  const absences = await db.select().from(s.absences)

  for (let i = 0; i < AMOUNTS.length; i++) {
    const offset = i - (AMOUNTS.length - 1)
    const month = shiftMonth(thisMonth, offset)
    const status = offset === 0 ? 'open' : offset === -1 ? 'finalized' : 'settled'
    const [cycle] = await db.insert(s.billCycles)
      .values({ cycleNumber: 12 + i, label: monthToLabel(month), status })
      .returning()
    const bills = await db.insert(s.bills).values(NAMES.map((name, n) => ({
      utilityId: utility(name).id,
      cycleId: cycle.id,
      amountCents: cents(AMOUNTS[i][n]),
      paymentDate: `${month}-${PAID_DAY[n]}`,
      usageStart: `${month}-01`,
      usageEnd: `${month}-${pad(lastDay(month))}`,
      notes: name === 'Electricity' && status === 'open' ? 'Includes the space heater week' : null,
    }))).returning()
    if (status === 'open') continue

    const engineBills: EngineBill[] = bills.map(b => {
      const u = utilities.find(x => x.id === b.utilityId)!
      return {
        id: b.id, utilityId: b.utilityId, amountCents: b.amountCents,
        usageStart: b.usageStart, usageEnd: b.usageEnd,
        splitMethod: u.splitMethod, ownerId: u.ownerId, deductFromUtilityId: u.deductFromUtilityId,
      }
    })
    const { splits, dues } = computeCycleSplits(engineBills, mates, absences)
    await db.insert(s.splits).values(splits)
    await db.insert(s.payments).values(dues.map((d, n) => {
      const mark: Mark = status === 'settled' ? 'paid' : FINALIZED_MARKS[n]
      return {
        cycleId: cycle.id, housemateId: d.housemateId, amountDueCents: d.amountDueCents,
        paid: mark === 'paid', venmoRequested: mark !== 'unpaid',
      }
    }))
  }

  // One signed session per invented housemate. They decode only with this harness's AUTH_SECRET.
  const cookies: Record<string, string> = {}
  for (const m of mates) {
    cookies[m.email] = await encode({
      token: { name: m.name, email: m.email, sub: `verify-${m.id}` },
      secret: secret!, salt: 'authjs.session-token', maxAge: 30 * 86400,
    })
  }
  writeFileSync(cookiesFile!, JSON.stringify(cookies, null, 2), { mode: 0o600 })

  console.log(`seeded ${mates.length} housemates, ${utilities.length} utilities, ${AMOUNTS.length} cycles (open: ${monthToLabel(thisMonth)})`)
  await client.end()
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})

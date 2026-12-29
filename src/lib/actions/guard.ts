import { eq } from 'drizzle-orm'
import { auth } from '@/auth'
import { db } from '@/db'
import { housemates } from '@/db/schema'

export async function requireUser(): Promise<{ email: string; housemateId: number }> {
  const session = await auth()
  const email = session?.user?.email?.toLowerCase()
  if (!email) throw new Error('unauthorized')
  // A removed housemate keeps a valid session cookie for weeks, so membership is checked on every change.
  const [housemate] = await db.select().from(housemates).where(eq(housemates.email, email))
  if (!housemate?.isActive) throw new Error('unauthorized')
  return { email, housemateId: housemate.id }
}

import { cache } from 'react'
import { auth } from '@/auth'
import { listHousemates } from '@/lib/queries'

export type Viewer = {
  email: string
  /** The active housemate with the signed-in email, if there is one. */
  housemate: Awaited<ReturnType<typeof listHousemates>>[number] | null
  firstName: string
  initial: string
}

/** Who is signed in, or null. Cached for the request, so the layout and a page share one lookup. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth()
  const email = session?.user?.email
  if (!email) return null
  const mates = await listHousemates()
  const housemate = mates.find(h => h.email.toLowerCase() === email.toLowerCase()) ?? null
  const firstName = (housemate?.name || session.user?.name || email).trim().split(/[\s@]+/)[0]
  return { email, housemate, firstName, initial: firstName[0]?.toUpperCase() ?? '?' }
})

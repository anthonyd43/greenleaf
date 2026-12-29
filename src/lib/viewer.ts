import { cache } from 'react'
import { auth } from '@/auth'
import { listHousemates } from '@/lib/queries'

export type Viewer = {
  email: string
  housemate: Awaited<ReturnType<typeof listHousemates>>[number] | null
  firstName: string
  initial: string
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth()
  const email = session?.user?.email
  if (!email) return null
  const mates = await listHousemates()
  const housemate = mates.find(h => h.email.toLowerCase() === email.toLowerCase()) ?? null
  const firstName = (housemate?.name || session.user?.name || email).trim().split(/[\s@]+/)[0]
  return { email, housemate, firstName, initial: firstName[0]?.toUpperCase() ?? '?' }
})

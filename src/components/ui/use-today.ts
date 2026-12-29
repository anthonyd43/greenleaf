import { useSyncExternalStore } from 'react'
import { localIsoDate } from '@/lib/dates'

const neverChanges = () => () => {}

/** The viewer's date. null on the server and while hydrating: only the browser knows it. */
export function useToday(): string | null {
  return useSyncExternalStore(neverChanges, () => localIsoDate(new Date()), () => null)
}

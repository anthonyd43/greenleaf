export type Member = { id: number; email: string; isActive: boolean }

/** What inviting an email does. A removed housemate keeps their row because past cycles point at it, so inviting them again brings that row back. */
export type InviteOutcome = { kind: 'create' } | { kind: 'reactivate'; id: number } | { kind: 'already-member' }

export function resolveInvite(email: string, everyone: Member[]): InviteOutcome {
  const wanted = email.trim().toLowerCase()
  const match = everyone.find(m => m.email.trim().toLowerCase() === wanted)
  if (!match) return { kind: 'create' }
  return match.isActive ? { kind: 'already-member' } : { kind: 'reactivate', id: match.id }
}

export type RemovalBlock = 'self' | 'last' | 'personal-bill-open'

export function removalBlock({
  targetId,
  viewerId,
  activeIds,
  ownersBilledInOpenCycles,
}: {
  targetId: number
  /** Housemate id of the signed-in person. */
  viewerId: number | null
  activeIds: number[]
  /** Owner ids of personal utilities that have a bill in an open cycle. */
  ownersBilledInOpenCycles: number[]
}): RemovalBlock | null {
  if (targetId === viewerId) return 'self'
  if (activeIds.length === 1 && activeIds[0] === targetId) return 'last'
  // A personal bill is owed by its owner alone, so without them nobody would owe it.
  if (ownersBilledInOpenCycles.includes(targetId)) return 'personal-bill-open'
  return null
}

/** Who a finalized cycle was split between: the housemates its stored payments and splits name, whether or not they still live here. Keeps the order of `everyone`. */
export function frozenCycleMembers<H extends { id: number }>(everyone: H[], rows: { housemateId: number }[]): H[] {
  const named = new Set(rows.map(r => r.housemateId))
  return everyone.filter(h => named.has(h.id))
}

/** A personal utility whose owner has been removed takes no new bills. */
export function isRetiredUtility(utility: { ownerId: number | null }, activeIds: ReadonlySet<number>): boolean {
  return utility.ownerId != null && !activeIds.has(utility.ownerId)
}

/**
 * A reopened cycle is split again between today's housemates. If they are not the people it was
 * finalized for, reopening would move its shares onto different people, so it stays closed.
 * A cycle with no stored rows has nothing frozen to lose.
 */
export function householdChangedSince(frozenMemberIds: number[], activeIds: number[]): boolean {
  if (frozenMemberIds.length === 0) return false
  const frozen = new Set(frozenMemberIds)
  const active = new Set(activeIds)
  return frozen.size !== active.size || [...frozen].some(id => !active.has(id))
}

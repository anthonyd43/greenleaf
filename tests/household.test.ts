import { describe, expect, it } from 'vitest'
import { frozenCycleMembers, householdChangedSince, isRetiredUtility, removalBlock, resolveInvite } from '@/lib/household'

const everyone = [
  { id: 1, email: 'maya@example.com', isActive: true },
  { id: 2, email: 'Jonah@Example.com', isActive: false },
]

describe('resolveInvite', () => {
  it('creates a row for an email nobody has', () => {
    expect(resolveInvite('leo@example.com', everyone)).toEqual({ kind: 'create' })
  })

  it('brings a removed housemate back on their own row', () => {
    expect(resolveInvite('jonah@example.com', everyone)).toEqual({ kind: 'reactivate', id: 2 })
  })

  it('reports a current housemate, ignoring case and surrounding spaces', () => {
    expect(resolveInvite('  MAYA@example.com ', everyone)).toEqual({ kind: 'already-member' })
  })
})

describe('removalBlock', () => {
  const base = { targetId: 2, viewerId: 1, activeIds: [1, 2, 3], ownersBilledInOpenCycles: [] as number[] }

  it('lets one housemate remove another', () => {
    expect(removalBlock(base)).toBeNull()
  })

  it('does not let you remove yourself, even with a personal bill open', () => {
    expect(removalBlock({ ...base, targetId: 1, activeIds: [1], ownersBilledInOpenCycles: [1] })).toBe('self')
  })

  it('keeps at least one housemate', () => {
    expect(removalBlock({ ...base, viewerId: null, activeIds: [2], ownersBilledInOpenCycles: [2] })).toBe('last')
  })

  it('waits for the owner of a personal bill in an open cycle', () => {
    expect(removalBlock({ ...base, ownersBilledInOpenCycles: [2] })).toBe('personal-bill-open')
  })

  it('is not held up by someone else\'s personal bill', () => {
    expect(removalBlock({ ...base, ownersBilledInOpenCycles: [3] })).toBeNull()
  })
})

describe('frozenCycleMembers', () => {
  const mates = [{ id: 1 }, { id: 2 }, { id: 3 }]

  it('names the people the stored rows name, in household order', () => {
    const rows = [{ housemateId: 2 }, { housemateId: 1 }, { housemateId: 2 }]
    expect(frozenCycleMembers(mates, rows)).toEqual([{ id: 1 }, { id: 2 }])
  })
})

describe('isRetiredUtility', () => {
  const active = new Set([1])

  it('retires a personal utility whose owner has been removed', () => {
    expect(isRetiredUtility({ ownerId: 2 }, active)).toBe(true)
  })

  it('keeps shared utilities and those of current housemates', () => {
    expect(isRetiredUtility({ ownerId: null }, active)).toBe(false)
    expect(isRetiredUtility({ ownerId: 1 }, active)).toBe(false)
  })
})

describe('householdChangedSince', () => {
  it('is unchanged when the cycle was finalized for exactly today\'s housemates', () => {
    expect(householdChangedSince([1, 2, 3], [3, 2, 1])).toBe(false)
  })

  it('has changed once someone the cycle was split with is removed', () => {
    expect(householdChangedSince([1, 2, 3], [1, 2])).toBe(true)
  })

  it('has changed once someone new has joined', () => {
    expect(householdChangedSince([1, 2], [1, 2, 3])).toBe(true)
  })

  it('has changed when one person replaced another', () => {
    expect(householdChangedSince([1, 2], [1, 3])).toBe(true)
  })

  it('leaves a cycle with nothing stored free to reopen', () => {
    expect(householdChangedSince([], [1, 2])).toBe(false)
  })
})

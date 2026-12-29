import { describe, expect, it } from 'vitest'
import { awayDaysInMonth, billsMissingUsage, chargingBreakdown, cycleName, cycleShortName } from '@/components/cycles/facts'
import { computeCycleSplits } from '@/lib/split/engine'

function row(id: number, utilityId: number, amountCents: number, ownerId: number | null = null, deduct: number | null = null) {
  return {
    bill: { id, utilityId, amountCents, status: 'confirmed' as const, usageStart: null, usageEnd: null, splitOverride: null },
    utility: { name: `u${utilityId}`, splitMethod: 'even' as const, ownerId, deductFromUtilityId: deduct },
  }
}

describe('cycle names', () => {
  it('spells out a single month and keeps a range as written', () => {
    expect(cycleName('Dec 2026')).toBe('December 2026')
    expect(cycleShortName('Dec 2026')).toBe('December')
    expect(cycleName('Jun–Jul 2025')).toBe('Jun–Jul 2025')
    expect(cycleShortName('Jun–Jul 2025')).toBe('Jun–Jul 2025')
  })
})

describe('chargingBreakdown', () => {
  it('takes a personal bill out of the same bill the engine does', () => {
    const rows = [row(1, 1, 5000), row(2, 1, 9000), row(3, 2, 2000, 7, 1)]
    const inside = chargingBreakdown(rows).insideBill
    const engine = computeCycleSplits(
      rows.map(({ bill, utility }) => ({ ...bill, splitMethod: utility.splitMethod, ownerId: utility.ownerId, deductFromUtilityId: utility.deductFromUtilityId })),
      [{ id: 7 }],
      [],
    )
    expect(inside.get(2)).toBe(2000)
    expect(engine.splits.find(s => s.billId === 2)?.amountCents).toBe(9000 - 2000)
  })

  it('puts a personal bill on top when the cycle has nothing to take it out of', () => {
    expect(chargingBreakdown([row(3, 2, 2000, 7, 1)])).toMatchObject({ onTop: ['u2'], onTopCents: 2000, metered: [] })
  })
})

describe('billsMissingUsage', () => {
  it('lists only shared bills split by days home with no dates', () => {
    const byDays = row(1, 1, 100)
    byDays.bill = { ...byDays.bill, splitOverride: 'person_day' as never }
    expect(billsMissingUsage([byDays, row(2, 2, 100)]).map(r => r.bill.id)).toEqual([1])
  })
})

describe('awayDaysInMonth', () => {
  it('clips to the month and counts overlapping entries once', () => {
    const away = awayDaysInMonth(
      [
        { housemateId: 1, startDate: '2026-11-28', endDate: '2026-12-03' },
        { housemateId: 1, startDate: '2026-12-02', endDate: '2026-12-04' },
        { housemateId: 2, startDate: '2026-10-01', endDate: '2026-10-05' },
      ],
      '2026-12',
    )
    expect([...away]).toEqual([[1, 4]])
  })
})

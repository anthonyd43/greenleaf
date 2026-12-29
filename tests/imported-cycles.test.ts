import { describe, expect, it } from 'vitest'
import { freezeSkipReason, PAYMENT_MARKS, withDerivedUsage } from '@/lib/imported-cycles'
import type { EngineBill } from '@/lib/split/engine'
import { cycleStatusFromPayments } from '@/lib/status'

const bill = (id: number, usageStart: string | null, usageEnd: string | null): EngineBill => ({
  id, utilityId: 1, amountCents: 10000, usageStart, usageEnd,
  splitMethod: 'person_day', ownerId: null, deductFromUtilityId: null,
})

describe('withDerivedUsage', () => {
  it('fills in dates from the free-text usage period', () => {
    const [b] = withDerivedUsage([bill(1, null, null)], new Map([[1, '05/04/26 - 06/02/26']]), 'Jun 2026')
    expect([b.usageStart, b.usageEnd]).toEqual(['2026-05-04', '2026-06-02'])
  })

  it('keeps dates the bill already has', () => {
    const [b] = withDerivedUsage([bill(1, '2026-06-01', '2026-06-30')], new Map([[1, '05/04/26 - 06/02/26']]), 'Jun 2026')
    expect([b.usageStart, b.usageEnd]).toEqual(['2026-06-01', '2026-06-30'])
  })

  it('leaves a bill without usable text undated, so it splits evenly', () => {
    const [none, blank] = withDerivedUsage([bill(1, null, null), bill(2, null, null)], new Map([[2, '  ']]), 'Jun 2026')
    expect([none.usageStart, none.usageEnd, blank.usageStart, blank.usageEnd]).toEqual([null, null, null, null])
  })
})

describe('PAYMENT_MARKS', () => {
  it.each(['finalized', 'requested', 'settled'] as const)('keeps a %s cycle %s once every housemate has them', status => {
    const rows = [PAYMENT_MARKS[status], PAYMENT_MARKS[status], PAYMENT_MARKS[status]]
    expect(cycleStatusFromPayments(rows)).toBe(status)
  })
})

describe('freezeSkipReason', () => {
  it('freezes a closed cycle that has bills and nothing stored', () => {
    expect(freezeSkipReason({ status: 'settled', hasConfirmedBills: true, hasStoredRows: false })).toBeNull()
  })

  it('leaves an open cycle to be finalized in the app', () => {
    expect(freezeSkipReason({ status: 'open', hasConfirmedBills: true, hasStoredRows: false })).toBe('still open')
  })

  it('never rewrites a cycle that already has stored splits or payments', () => {
    expect(freezeSkipReason({ status: 'settled', hasConfirmedBills: true, hasStoredRows: true })).toBe('already frozen')
  })

  it('skips a cycle with nothing to split', () => {
    expect(freezeSkipReason({ status: 'finalized', hasConfirmedBills: false, hasStoredRows: false })).toBe('no confirmed bills')
  })
})

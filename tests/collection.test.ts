import { expect, test } from 'vitest'
import { summarizePayments } from '@/lib/collection'

const row = (amountDueCents: number, paid: boolean, venmoRequested: boolean) => ({ amountDueCents, paid, venmoRequested })

test('counts each row once, with paid taking precedence over requested', () => {
  expect(
    summarizePayments([
      row(12374, false, false),
      row(8578, true, true),
      row(9482, false, true),
      row(11456, false, false),
      row(100, true, false),
    ]),
  ).toEqual({ count: 5, dueCents: 41990, paidCents: 8678, paidCount: 2, requestedCount: 1, unpaidCount: 2 })
})

test('is all zeros with no rows', () => {
  expect(summarizePayments([])).toEqual({
    count: 0, dueCents: 0, paidCents: 0, paidCount: 0, requestedCount: 0, unpaidCount: 0,
  })
})

import { describe, expect, it } from 'vitest'
import { cycleStatusFromPayments } from '@/lib/status'

const unpaid = { paid: false, venmoRequested: false }
const requested = { paid: false, venmoRequested: true }
const paid = { paid: true, venmoRequested: false }

describe('cycleStatusFromPayments', () => {
  it('is settled once every row is paid, requested or not', () => {
    expect(cycleStatusFromPayments([paid, paid, { paid: true, venmoRequested: true }])).toBe('settled')
  })

  it('is requested when your own share is paid and everyone else has a request', () => {
    expect(cycleStatusFromPayments([paid, requested, requested])).toBe('requested')
  })

  it('stays finalized while your own share is neither paid nor requested', () => {
    expect(cycleStatusFromPayments([unpaid, requested, requested])).toBe('finalized')
  })

  it('is finalized before anyone is asked or pays', () => {
    expect(cycleStatusFromPayments([unpaid, unpaid])).toBe('finalized')
  })
})

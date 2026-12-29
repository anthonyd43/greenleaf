import type { BadgeVariant } from '@/components/ui/badge'
import type { cycleStatusEnum } from '@/db/schema'

export type CycleStatus = (typeof cycleStatusEnum.enumValues)[number]
export type PaymentState = 'paid' | 'requested' | 'unpaid'

export const CYCLE_STEPS = ['open', 'finalized', 'requested', 'settled'] as const satisfies readonly CycleStatus[]

export const CYCLE_STATUS: Record<CycleStatus, { label: string; badge: BadgeVariant; step: number }> = {
  open: { label: 'Open', badge: 'open', step: 0 },
  finalized: { label: 'Finalized', badge: 'finalized', step: 1 },
  requested: { label: 'Requested', badge: 'requested', step: 2 },
  settled: { label: 'Settled', badge: 'settled', step: 3 },
}

export const PAYMENT_STATE: Record<PaymentState, { label: string; badge: BadgeVariant }> = {
  paid: { label: 'Paid', badge: 'paid' },
  requested: { label: 'Requested', badge: 'requested' },
  unpaid: { label: 'Unpaid', badge: 'unpaid' },
}

export function paymentState(row: { paid: boolean; venmoRequested: boolean }): PaymentState {
  if (row.paid) return 'paid'
  return row.venmoRequested ? 'requested' : 'unpaid'
}

/** Where a finalized cycle stands, given its payment rows. A paid row needs no request. */
export function cycleStatusFromPayments(
  rows: readonly { paid: boolean; venmoRequested: boolean }[],
): Exclude<CycleStatus, 'open'> {
  if (rows.every(row => row.paid)) return 'settled'
  return rows.every(row => row.paid || row.venmoRequested) ? 'requested' : 'finalized'
}

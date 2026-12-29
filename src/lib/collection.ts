import { paymentState } from '@/lib/status'

export type CollectionSummary = {
  count: number
  dueCents: number
  paidCents: number
  paidCount: number
  requestedCount: number
  unpaidCount: number
}

/** Progress over a cycle's payment rows. Every row counts, including the signed-in housemate's. */
export function summarizePayments(
  rows: readonly { amountDueCents: number; paid: boolean; venmoRequested: boolean }[],
): CollectionSummary {
  const summary = { count: 0, dueCents: 0, paidCents: 0, paidCount: 0, requestedCount: 0, unpaidCount: 0 }
  for (const row of rows) {
    const state = paymentState(row)
    summary.count += 1
    summary.dueCents += row.amountDueCents
    if (state === 'paid') summary.paidCents += row.amountDueCents
    summary[`${state}Count`] += 1
  }
  return summary
}

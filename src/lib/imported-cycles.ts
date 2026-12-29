import type { EngineBill } from '@/lib/split/engine'
import type { CycleStatus } from '@/lib/status'
import { deriveUsagePeriod } from '@/lib/usage-period'

/**
 * An imported bill often has its usage period only as free text. This fills in the dates that
 * text gives, so a by-days bill can be prorated. Dates already on the bill win.
 */
export function withDerivedUsage(
  bills: EngineBill[],
  usageTextByBillId: ReadonlyMap<number, string | null>,
  cycleLabel: string,
): EngineBill[] {
  return bills.map(b => {
    if (b.usageStart != null && b.usageEnd != null) return b
    const derived = deriveUsagePeriod(usageTextByBillId.get(b.id) ?? null, cycleLabel)
    if (!derived) return b
    return { ...b, usageStart: b.usageStart ?? derived.start, usageEnd: b.usageEnd ?? derived.end }
  })
}

type ClosedStatus = Exclude<CycleStatus, 'open'>

/**
 * The payment marks a closed cycle's status already implies. Freezing an imported cycle gives every
 * housemate these marks, so the cycle keeps the status it had.
 */
export const PAYMENT_MARKS: Record<ClosedStatus, { paid: boolean; venmoRequested: boolean }> = {
  finalized: { paid: false, venmoRequested: false },
  requested: { paid: false, venmoRequested: true },
  settled: { paid: true, venmoRequested: true },
}

export type CycleStorage = { status: CycleStatus; hasConfirmedBills: boolean; hasStoredRows: boolean }

/** Why a cycle is left alone by the freeze, or null when it is an imported cycle to freeze. */
export function freezeSkipReason({ status, hasConfirmedBills, hasStoredRows }: CycleStorage): string | null {
  if (status === 'open') return 'still open'
  if (hasStoredRows) return 'already frozen'
  if (!hasConfirmedBills) return 'no confirmed bills'
  return null
}

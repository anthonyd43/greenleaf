import { Check, Lock, type LucideIcon } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

export type BadgeVariant =
  | 'open'
  | 'finalized'
  | 'requested'
  | 'settled'
  | 'paid'
  | 'unpaid'
  | 'neutral'
  | 'draft'
  | 'personal'
  /** Legacy name for 'unpaid', until the old cycle page is rebuilt. */
  | 'pending'

const VARIANTS: Record<BadgeVariant, { className: string; icon?: LucideIcon }> = {
  open: { className: 'open' },
  finalized: { className: 'finalized' },
  requested: { className: 'requested' },
  settled: { className: 'paid', icon: Check },
  paid: { className: 'paid' },
  unpaid: { className: 'unpaid' },
  neutral: { className: 'finalized' },
  draft: { className: 'draft' },
  personal: { className: 'personal', icon: Lock },
  pending: { className: 'unpaid' },
}

export function Badge({
  variant,
  className,
  children,
}: {
  variant: BadgeVariant
  className?: string
  children: React.ReactNode
}) {
  const { className: look, icon: Icon } = VARIANTS[variant]
  return (
    <span className={twMerge('badge', look, Icon && 'has-ic', className)}>
      {Icon && <Icon className="ic s12" aria-hidden="true" />}
      {children}
    </span>
  )
}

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

const VARIANTS: Record<BadgeVariant, { className: string; icon?: LucideIcon }> = {
  open: { className: 'open' },
  finalized: { className: 'plain' },
  requested: { className: 'requested' },
  settled: { className: 'paid', icon: Check },
  paid: { className: 'paid', icon: Check },
  unpaid: { className: 'unpaid' },
  neutral: { className: 'plain' },
  draft: { className: 'draft' },
  personal: { className: 'personal', icon: Lock },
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

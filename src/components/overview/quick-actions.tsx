import Link from 'next/link'
import { ArrowRightLeft, CalendarDays, Plus } from 'lucide-react'

export function QuickActions({ settleHref }: { settleHref: string }) {
  const actions = [
    { href: '/bills?add=1', label: 'Add bill', icon: Plus },
    { href: '/absences', label: 'Log absence', icon: CalendarDays },
    { href: settleHref, label: 'Settle up', icon: ArrowRightLeft },
  ]
  return (
    <div className="grid-3">
      {actions.map(({ href, label, icon: Icon }) => (
        <Link
          key={label}
          href={href}
          className="glass flex items-center gap-3 rounded-[var(--radius-lg)] px-[18px] py-3.5 font-medium max-desk:flex-col max-desk:items-start max-desk:gap-2 max-desk:p-3.5 max-desk:text-[13px]"
        >
          <Icon className="ic s20 text-ink-accent" />
          {label}
        </Link>
      ))}
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, ChevronRight, Layers, LayoutDashboard, Plus, ReceiptText, Settings } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { CycleProgress } from '@/components/ui/cycle-progress'
import { LeafLogo } from '@/components/ui/leaf-logo'
import type { getShellSummary } from '@/lib/queries'

type Summary = Awaited<ReturnType<typeof getShellSummary>> | null
type User = { name: string; email: string | null; initial: string }

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/bills', label: 'Bills', icon: ReceiptText },
  { href: '/cycles', label: 'Cycles', icon: Layers },
  { href: '/absences', label: 'Absences', icon: CalendarDays },
  { href: '/settings', label: 'Settings', icon: Settings },
]

function NavItems({ pathname, extras = {} }: { pathname: string; extras?: Record<string, React.ReactNode> }) {
  return NAV.map(({ href, label, icon: Icon }) => {
    const active = pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))
    return (
      <Link key={href} href={href} className={active ? 'nav-item on' : 'nav-item'} aria-current={active ? 'page' : undefined}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        {label}
        {extras[href]}
      </Link>
    )
  })
}

export function AppShell({ user, summary, children }: { user: User; summary: Summary; children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/signin') return children

  const open = summary?.open
  const extras = {
    '/bills': open && <span className="t-cap c-3 num ml-auto">{summary.billCount}</span>,
    '/cycles': summary && summary.toSettle > 0 && (
      <span className="t-cap c-warn num ml-auto flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        {summary.toSettle} to settle
      </span>
    ),
  }
  const brand = (
    <>
      <LeafLogo size={22} />
      <span className="text-sm font-semibold tracking-tight">Greenleaf</span>
    </>
  )

  return (
    <div className="app">
      <header className="topbar">
        <Link href="/" className="flex items-center gap-2">{brand}</Link>
        <Link
          href="/settings"
          className="relative rounded-full after:absolute after:-inset-1.5"
          aria-label="Account and sign out"
          title={`${user.name} · account`}
        >
          <Avatar name={user.initial} me size={28} />
        </Link>
      </header>
      <aside className="sidebar">
        <Link href="/" className="flex items-center gap-2.5 px-2 pt-1 pb-3.5">{brand}</Link>
        {open && (
          <Link href="/bills?add=1" className="btn full mb-3.5 flex-none">
            <Plus className="ic s14" aria-hidden="true" />
            Add bill
          </Link>
        )}
        <nav className="flex flex-col gap-1.5" aria-label="Primary">
          <NavItems pathname={pathname} extras={extras} />
        </nav>
        <span className="flex-1" />
        {open && <CycleProgress cycleId={open.id} label={open.label} />}
        <Link href="/settings" className="flex items-center gap-2.5 rounded-xl p-2" aria-label="Account and sign out">
          <Avatar name={user.initial} me size={28} />
          <span className="min-w-0 flex-1">
            <span className="t-cap block truncate font-medium">{user.name}</span>
            {user.email && <span className="t-cap c-3 block truncate">{user.email}</span>}
          </span>
          <ChevronRight className="ic s14 c-3" aria-hidden="true" />
        </Link>
      </aside>
      <main className="main">{children}</main>
      <nav className="tabbar" aria-label="Primary">
        <NavItems pathname={pathname} />
      </nav>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, Layers, LayoutDashboard, ReceiptText, Settings } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { LeafLogo } from '@/components/ui/leaf-logo'

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/bills', label: 'Bills', icon: ReceiptText },
  { href: '/cycles', label: 'Cycles', icon: Layers },
  { href: '/absences', label: 'Absences', icon: CalendarDays },
  { href: '/settings', label: 'Settings', icon: Settings },
]

function NavItems({ pathname }: { pathname: string }) {
  return NAV.map(({ href, label, icon: Icon }) => {
    const active = pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))
    return (
      <Link key={href} href={href} className={active ? 'nav-item on' : 'nav-item'} aria-current={active ? 'page' : undefined}>
        <span className="pill">
          <Icon className="ic" />
        </span>
        {label}
      </Link>
    )
  })
}

/** Rail on desktop, top bar and tab bar on phones, around the page. */
export function AppShell({
  firstName,
  initial,
  children,
}: {
  firstName: string
  initial: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  // The sign-in page is full screen, even for someone who already has a session.
  if (pathname === '/signin') return children

  const account = (
    <Link
      href="/settings"
      className="relative rounded-full after:absolute after:-inset-1"
      aria-label="Account and sign out"
      title={`${firstName} · account`}
    >
      <Avatar name={initial} me />
    </Link>
  )

  return (
    <div className="app">
      <header className="topbar">
        <Link href="/" className="flex items-center gap-2">
          <LeafLogo size={26} />
          <span className="t-card">Greenleaf</span>
        </Link>
        {account}
      </header>
      <aside className="rail glass raised">
        <Link href="/" className="logo h-9" aria-label="Greenleaf">
          <LeafLogo size={30} />
        </Link>
        <nav className="flex flex-col items-center gap-1.5" aria-label="Primary">
          <NavItems pathname={pathname} />
        </nav>
        <span className="spacer" />
        {account}
      </aside>
      <main className="main">{children}</main>
      <nav className="tabbar glass raised" aria-label="Primary">
        <NavItems pathname={pathname} />
      </nav>
    </div>
  )
}

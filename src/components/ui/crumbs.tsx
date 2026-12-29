import Link from 'next/link'
import { Fragment } from 'react'
import { ChevronRight } from 'lucide-react'

/** The trail above a page title. The last entry is this page. */
export function Crumbs({ trail, current }: { trail: { href: string; label: string }[]; current: string }) {
  return (
    <nav className="crumb" aria-label="Breadcrumb">
      {trail.map(({ href, label }) => (
        <Fragment key={href}>
          <Link href={href} className="hover:text-tx max-desk:py-2">{label}</Link>
          <ChevronRight className="ic s12" aria-hidden="true" />
        </Fragment>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  )
}

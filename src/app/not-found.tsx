import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="page">
      <div className="card center-card">
        <h1 className="t-section">We couldn’t find that page</h1>
        <p className="t-sm c-2">The link may be old, or what it pointed to has been deleted.</p>
        <Link href="/" className="btn primary mt-2">
          <ArrowLeft className="ic s14" />
          Go to Overview
        </Link>
      </div>
    </div>
  )
}

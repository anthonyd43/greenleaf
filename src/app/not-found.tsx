import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="relative z-[1] self-center py-16 max-desk:px-4">
      <div className="glass card mx-auto flex max-w-[460px] flex-col items-center gap-3 p-8 text-center">
        <h1 className="t-section">We couldn’t find that page</h1>
        <p className="t-sm c-2">The link may be old, or what it pointed to has been deleted.</p>
        <Link href="/" className="btn primary mt-2">
          <ArrowLeft className="ic s16" />
          Go to Overview
        </Link>
      </div>
    </div>
  )
}

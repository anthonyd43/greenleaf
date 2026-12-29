'use client'

import Link from 'next/link'
import { RotateCcw, TriangleAlert } from 'lucide-react'

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="page">
      <div className="card center-card" role="alert">
        <TriangleAlert className="ic s20 text-danger" />
        <h1 className="t-section">Something went wrong</h1>
        <p className="t-sm c-2">This page didn’t load. Try again, or go back to the overview.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn primary" onClick={() => retry()}>
            <RotateCcw className="ic s14" />
            Try again
          </button>
          <Link href="/" className="btn">
            Go to Overview
          </Link>
        </div>
      </div>
    </div>
  )
}

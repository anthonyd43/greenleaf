'use client'

import Link from 'next/link'
import { RotateCcw, TriangleAlert } from 'lucide-react'

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="relative z-[1] self-center py-16 max-desk:px-4">
      <div className="glass card mx-auto flex max-w-[460px] flex-col items-center gap-3 p-8 text-center" role="alert">
        <TriangleAlert className="ic s20 text-status-danger" />
        <h1 className="t-section">Something went wrong</h1>
        <p className="t-sm c-2">This page didn’t load. Try again, or go back to the overview.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn primary" onClick={() => retry()}>
            <RotateCcw className="ic s16" />
            Try again
          </button>
          <Link href="/" className="btn glassy">
            Go to Overview
          </Link>
        </div>
      </div>
    </div>
  )
}

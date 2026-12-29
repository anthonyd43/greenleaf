'use client'

import { useFormStatus } from 'react-dom'
import { LoaderCircle } from 'lucide-react'

export function FinalizeButton({ blocked, children }: { blocked: boolean; children: React.ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className="btn primary" disabled={blocked || pending} aria-busy={pending}>
      {pending && <LoaderCircle className="ic s16 animate-spin" />}
      {children}
    </button>
  )
}

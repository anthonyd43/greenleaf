import { LoaderCircle } from 'lucide-react'

export default function Loading() {
  return (
    <div className="page">
      <div className="card center-card flex-row justify-center" role="status">
        <LoaderCircle className="ic s20 c-accent animate-spin" />
        <span className="t-sm c-2">Loading…</span>
      </div>
    </div>
  )
}

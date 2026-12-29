import { LoaderCircle } from 'lucide-react'

export default function Loading() {
  return (
    <div className="relative z-[1] self-center py-16 max-rail:px-4">
      <div className="glass card mx-auto flex max-w-[460px] items-center justify-center gap-3 p-8" role="status">
        <LoaderCircle className="ic s20 c-accent animate-spin" />
        <span className="t-sm c-2">Loading…</span>
      </div>
    </div>
  )
}

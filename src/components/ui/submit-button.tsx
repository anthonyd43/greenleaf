'use client'

import { useFormStatus } from 'react-dom'
import { LoaderCircle } from 'lucide-react'

export function SubmitButton({
  className,
  pendingLabel,
  disabled = false,
  children,
  ...props
}: React.ComponentProps<'button'> & { pendingLabel: string }) {
  const { pending } = useFormStatus()
  return (
    <button {...props} type="submit" className={className} disabled={disabled || pending} aria-busy={pending}>
      {pending && <LoaderCircle className="ic s14 animate-spin" />}
      {pending ? pendingLabel : children}
    </button>
  )
}

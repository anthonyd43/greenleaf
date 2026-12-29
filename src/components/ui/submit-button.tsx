'use client'

import { useFormStatus } from 'react-dom'
import { LoaderCircle } from 'lucide-react'

export function SubmitButton({
  className,
  pendingLabel,
  pending: submitting,
  disabled = false,
  children,
  ...props
}: React.ComponentProps<'button'> & {
  pendingLabel: string
  /** For a button outside its form, where the form's status does not reach. */
  pending?: boolean
}) {
  const status = useFormStatus()
  const pending = submitting ?? status.pending
  return (
    <button {...props} type="submit" className={className} disabled={disabled || pending} aria-busy={pending}>
      {pending && <LoaderCircle className="ic s14 animate-spin" />}
      {pending ? pendingLabel : children}
    </button>
  )
}

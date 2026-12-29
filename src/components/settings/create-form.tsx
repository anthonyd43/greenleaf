'use client'

import { useState, useTransition } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import type { ActionResult } from '@/lib/action-result'

export function CreateForm({
  action,
  submitLabel,
  pendingLabel,
  submitClassName,
  doneLabel,
  onDone,
  secondary,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<ActionResult>
  submitLabel: React.ReactNode
  pendingLabel: string
  submitClassName: string
  doneLabel: string
  onDone?: () => void
  secondary?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<ActionResult | null>(null)

  return (
    <form
      className={className}
      onChange={() => setResult(null)}
      // Not the `action` prop: React resets the form after an action, even one that returned an error.
      onSubmit={event => {
        event.preventDefault()
        const form = event.currentTarget
        const formData = new FormData(form)
        setResult(null)
        startTransition(async () => {
          const next = await action(formData)
          if (next.ok) form.reset()
          setResult(next)
          if (next.ok) onDone?.()
        })
      }}
    >
      {children}
      {result?.ok === false && (
        <p className="help error" role="alert">
          {result.error}
        </p>
      )}
      <div className="hstack">
        <button type="submit" className={submitClassName} disabled={pending} aria-busy={pending}>
          {pending && <LoaderCircle className="ic s14 animate-spin" />}
          {pending ? pendingLabel : submitLabel}
        </button>
        {secondary}
        <span className="t-sm inline-flex items-center gap-1.5 font-medium text-status-paid" role="status">
          {result?.ok && (
            <>
              <Check className="ic s16" />
              {doneLabel}
            </>
          )}
        </span>
      </div>
    </form>
  )
}

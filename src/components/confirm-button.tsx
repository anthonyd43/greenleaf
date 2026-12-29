'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { LoaderCircle } from 'lucide-react'

/**
 * A destructive server action behind an inline "are you sure". Inside a `.row`, the question
 * takes over the whole row; anywhere else it replaces the trigger where it stands.
 */
export function ConfirmButton({
  action,
  fields,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  triggerClassName = 'btn danger sm',
  triggerLabel,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>
  /** Submitted to the action as hidden inputs. */
  fields: Record<string, string | number>
  message: React.ReactNode
  confirmLabel: string
  cancelLabel?: string
  triggerClassName?: string
  /** Accessible name for a trigger that is only an icon. */
  triggerLabel?: string
  /** Trigger content. */
  children: React.ReactNode
}) {
  const [asking, setAsking] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const cancelled = useRef(false)
  const messageId = useId()

  useEffect(() => {
    if (!asking && cancelled.current) {
      cancelled.current = false
      trigger.current?.focus()
    }
  }, [asking])

  function cancel() {
    cancelled.current = true
    setAsking(false)
  }

  if (!asking) {
    return (
      <button ref={trigger} type="button" className={triggerClassName} aria-label={triggerLabel} onClick={() => setAsking(true)}>
        {children}
      </button>
    )
  }

  return (
    <form
      data-confirming
      role="alertdialog"
      aria-labelledby={messageId}
      className="flex flex-wrap items-center gap-3"
      onKeyDown={e => e.key === 'Escape' && cancel()}
      action={async formData => {
        await action(formData)
        setAsking(false)
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <span id={messageId} className="t-strong min-w-0 grow">{message}</span>
      <Answers confirmLabel={confirmLabel} cancelLabel={cancelLabel} onCancel={cancel} />
    </form>
  )
}

function Answers({
  confirmLabel,
  cancelLabel,
  onCancel,
}: {
  confirmLabel: string
  cancelLabel: string
  onCancel: () => void
}) {
  const { pending } = useFormStatus()
  return (
    <span className="flex gap-2">
      {/* Focus lands on the safe answer. */}
      <button type="button" autoFocus className="btn glassy sm" disabled={pending} onClick={onCancel}>
        {cancelLabel}
      </button>
      <button type="submit" className="btn danger sm" disabled={pending} aria-busy={pending}>
        {pending && <LoaderCircle className="ic s14 animate-spin" />}
        {confirmLabel}
      </button>
    </span>
  )
}

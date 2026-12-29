'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { SubmitButton } from '@/components/absences/submit-button'

/** A form whose Save button shows it is working, then says "Saved" until the next edit. */
export function SaveForm({
  action,
  saveLabel,
  secondary,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>
  /** Accessible name for the Save button, e.g. "Save Maya's details". */
  saveLabel: string
  /** Sits beside Save. */
  secondary?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  const [saved, setSaved] = useState(false)
  return (
    <form
      className={className}
      onChange={() => setSaved(false)}
      action={async formData => {
        setSaved(false)
        await action(formData)
        setSaved(true)
      }}
    >
      {children}
      <div className="hstack mt-auto">
        <SubmitButton className="btn glassy sm max-rail:min-h-10" pendingLabel="Saving…" aria-label={saveLabel}>
          Save
        </SubmitButton>
        {secondary}
        <span className="t-sm inline-flex items-center gap-1.5 font-medium text-status-paid" role="status">
          {saved && (
            <>
              <Check className="ic s16" />
              Saved
            </>
          )}
        </span>
      </div>
    </form>
  )
}

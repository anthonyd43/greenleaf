import { useEffect, useRef, useState } from 'react'

/**
 * Counts how often the form around `ref` has been reset (React resets a form after its action).
 * Used as a `key`, it puts state-backed fields back to their defaults, as a reset does natively.
 */
export function useFormResets() {
  const ref = useRef<HTMLDivElement>(null)
  const [resets, setResets] = useState(0)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    // The event fires before the browser resets the fields; remounting that early would let the
    // reset blank the new select.
    const onReset = () => setTimeout(() => setResets(n => n + 1))
    form.addEventListener('reset', onReset)
    return () => form.removeEventListener('reset', onReset)
  }, [])
  return [ref, resets] as const
}

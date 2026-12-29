'use client'

export function VenmoButton({
  href,
  onTapAction,
  className,
  label,
  children,
}: {
  href: string
  onTapAction: () => Promise<void>
  className: string
  /** Accessible name. */
  label: string
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={label}
      onClick={() => { void onTapAction() }}
    >
      {children}
    </a>
  )
}

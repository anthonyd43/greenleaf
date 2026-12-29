export function LeafLogo({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M14 41.5C9.5 46.5 7 52.5 7.6 59c.1 1-1.6 1.2-2.2.3-.8-6.8 1.9-13.7 6.1-18.8Z"
        fill="var(--logo)"
      />
      <path
        d="M57 7C52 8 30 10 19 24c-6 7.6-8 15-6 20 4.5 11 25 13 38-2 8.3-9.6 7.3-27 6-35Z"
        fill="var(--logo)"
      />
      <path
        d="M15.5 43.5C27 28 41 17.5 53 12 40.5 20 28.5 30 19 44c-1.4 1.2-3 .8-3.5-.5Z"
        fill="var(--bg)"
        fillOpacity="0.9"
      />
    </svg>
  )
}

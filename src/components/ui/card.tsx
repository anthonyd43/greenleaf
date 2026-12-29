import { twMerge } from 'tailwind-merge'

const VARIANTS = {
  surface: 'card',
  accent: 'card hl',
  warn: 'card wn',
}

export function Card({
  variant = 'surface',
  flush = false,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  variant?: keyof typeof VARIANTS
  flush?: boolean
}) {
  return <div className={twMerge(VARIANTS[variant], flush && 'flush', className)} {...props} />
}

export function CardHeader({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="card-h">
      <h2 className="t-card">{title}</h2>
      {aside}
    </div>
  )
}

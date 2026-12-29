import { twMerge } from 'tailwind-merge'

const VARIANTS = {
  surface: 'glass card',
  raised: 'glass raised card',
  accent: 'glass accent card',
  well: 'well card',
}

export function Card({
  variant = 'surface',
  flush = false,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  variant?: keyof typeof VARIANTS
  /** No padding, for row lists and tables that run edge to edge. */
  flush?: boolean
}) {
  return <div className={twMerge(VARIANTS[variant], flush && 'flush', className)} {...props} />
}

export function CardHeader({ title, badge }: { title: string; badge?: React.ReactNode }) {
  return (
    <div className="card-h">
      <h2 className="t-card">{title}</h2>
      {badge}
    </div>
  )
}

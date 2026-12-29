import { twMerge } from 'tailwind-merge'

export function Avatar({
  name,
  me = false,
  size = 36,
  className,
}: {
  name: string
  /** The signed-in housemate. */
  me?: boolean
  size?: number
  className?: string
}) {
  const custom = size !== 36 && size !== 28
  return (
    <span
      className={twMerge('avatar', me && 'me', size === 28 && 'sm', className)}
      style={custom ? { width: size, height: size, fontSize: Math.round(size * 0.4) } : undefined}
    >
      {name[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

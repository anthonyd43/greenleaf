import { UtilityIcon } from '@/components/ui/utility-icon'

export function IconSquare({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span className={small ? 'tile sm' : 'tile'} aria-hidden="true">
      <UtilityIcon name={name} size={small ? 14 : 16} />
    </span>
  )
}

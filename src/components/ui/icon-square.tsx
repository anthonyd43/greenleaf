import { UtilityIcon } from '@/components/ui/utility-icon'

export function IconSquare({ name }: { name: string }) {
  return (
    <span className="tile">
      <UtilityIcon name={name} />
    </span>
  )
}

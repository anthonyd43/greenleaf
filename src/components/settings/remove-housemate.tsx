import { ConfirmButton } from '@/components/confirm-button'
import { removeHousemate } from '@/lib/actions/settings'

export function RemoveHousemate({ id, first, openCycleName }: { id: number; first: string; openCycleName: string | null }) {
  return (
    <ConfirmButton
      action={removeHousemate}
      fields={{ id }}
      message={
        openCycleName
          ? `Remove ${first}? They can no longer sign in, and ${openCycleName} will be split without them. Finalize it first if ${first} owes a share.`
          : `Remove ${first}? They can no longer sign in. Finalized cycles keep ${first}'s shares and payments.`
      }
      confirmLabel="Remove"
      triggerClassName="btn danger sm"
      triggerLabel={`Remove ${first} from the household`}
    >
      Remove from household
    </ConfirmButton>
  )
}

import { CreateForm } from '@/components/settings/create-form'
import { inviteHousemate } from '@/lib/actions/settings'

/** The add row at the foot of the housemates table. */
export function InviteCard() {
  return (
    <div role="region" aria-label="Invite a housemate" className="border-t border-line px-5 py-3 max-desk:px-3.5">
      <CreateForm
        action={inviteHousemate}
        submitLabel="Add to household"
        pendingLabel="Adding…"
        submitClassName="btn primary"
        doneLabel="Added"
        className="flex flex-wrap items-center gap-3 [&>[role=alert]]:order-last [&>[role=alert]]:basis-full"
      >
        <div className="grid min-w-0 flex-1 basis-96 grid-cols-3 gap-3 max-desk:basis-full max-desk:grid-cols-1">
          <label className="field">
            <span className="label sr-only">Name</span>
            <input name="name" placeholder="Name" className="input w-full" autoComplete="off" required />
          </label>
          <label className="field">
            <span className="label sr-only">Email</span>
            <input name="email" type="email" placeholder="name@example.com" className="input w-full" autoComplete="off" required />
          </label>
          <label className="field">
            <span className="label sr-only">Venmo username</span>
            <input name="venmoUsername" placeholder="Venmo username" className="input w-full" autoComplete="off" />
          </label>
        </div>
      </CreateForm>
    </div>
  )
}

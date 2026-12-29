import { UserPlus } from 'lucide-react'
import { CreateForm } from '@/components/settings/create-form'
import { Card } from '@/components/ui/card'
import { inviteHousemate } from '@/lib/actions/settings'

export function InviteCard({ openCycleName }: { openCycleName: string | null }) {
  return (
    <Card role="region" aria-label="Invite a housemate" className="col-span-full flex flex-col gap-4 border-dashed border-(--border-highlight)">
      <div className="hstack">
        <span className="tile">
          <UserPlus className="ic" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="t-card">Invite a housemate</h3>
          <p className="t-cap c-2 mt-0.5">They can sign in with Google using this email.</p>
        </div>
      </div>
      <CreateForm
        action={inviteHousemate}
        submitLabel="Add to household"
        pendingLabel="Adding…"
        submitClassName="btn primary sm"
        doneLabel="Added"
        className="flex flex-col gap-3.5"
      >
        <div className="grid grid-cols-3 gap-3 max-desk:grid-cols-1">
          <label className="field">
            <span className="label">Name</span>
            <input name="name" className="input w-full" autoComplete="off" required />
          </label>
          <label className="field">
            <span className="label">Email</span>
            <input name="email" type="email" placeholder="name@example.com" className="input w-full" autoComplete="off" required />
          </label>
          <label className="field">
            <span className="label">Venmo username</span>
            <input name="venmoUsername" placeholder="username" className="input w-full" autoComplete="off" />
          </label>
        </div>
        {openCycleName && (
          <p className="help">
            {openCycleName} is open, so they join its split as soon as you add them. If they moved in part-way through, mark
            the earlier days as away in Absences.
          </p>
        )}
      </CreateForm>
    </Card>
  )
}

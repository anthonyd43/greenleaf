import { Lock, LogOut } from 'lucide-react'
import { SubmitButton } from '@/components/ui/submit-button'
import { AddUtility } from '@/components/settings/add-utility'
import { InviteCard } from '@/components/settings/invite-card'
import { RemoveHousemate } from '@/components/settings/remove-housemate'
import { SaveForm } from '@/components/settings/save-form'
import { SectionNav } from '@/components/settings/section-nav'
import { UtilityRow } from '@/components/settings/utility-row'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { signOutAction } from '@/lib/actions/auth'
import { updateHousemate } from '@/lib/actions/settings'
import { cycleName } from '@/lib/cycle-month'
import { isRetiredUtility, removalBlock } from '@/lib/household'
import {
  getOpenCycle, listAllHousemates, listHousemates, listOpenPersonalBills, listUnfrozenImportedCycles, listUtilities,
} from '@/lib/queries'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

const SECTIONS = [
  { id: 'housemates', label: 'Housemates' },
  { id: 'utilities', label: 'Utilities' },
  { id: 'account', label: 'Account' },
]

export default async function SettingsPage() {
  const [mates, everyone, utils, viewer, openCycle, personalBills, unfrozen] = await Promise.all([
    listHousemates(), listAllHousemates(), listUtilities(), getViewer(), getOpenCycle(), listOpenPersonalBills(),
    listUnfrozenImportedCycles(),
  ])
  // Imported cycles are estimated from whoever is active, so the household stays as it is until they are stored.
  const householdLocked = unfrozen.length > 0
  const activeIds = new Set(mates.map(m => m.id))
  const openCycleName = openCycle ? cycleName(openCycle.label) : null
  const firstNameOf = (id: number) => everyone.find(m => m.id === id)?.name.split(' ')[0] ?? 'its owner'

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-5 max-rail:gap-4">
      <PageHeader title="Settings" sub="Housemates, utilities and your account" />
      <SectionNav sections={SECTIONS} />

      <section id="housemates" className="flex scroll-mt-6 flex-col gap-3.5">
        <div>
          <h2 className="t-section">Housemates</h2>
          <p className="t-sm c-2 mt-0.5">Email controls who can sign in. The Venmo username powers request links.</p>
        </div>
        <div className="grid-2 stack-m gap-5 max-rail:gap-4">
          {mates.map(m => {
            const isViewer = m.id === viewer?.housemate?.id
            const first = m.name.split(' ')[0]
            const block = removalBlock({
              targetId: m.id,
              viewerId: viewer?.housemate?.id ?? null,
              activeIds: mates.map(h => h.id),
              ownersBilledInOpenCycles: personalBills.map(b => b.ownerId),
            })
            const billedIn = personalBills.find(b => b.ownerId === m.id)
            return (
              <Card key={m.id} className="flex flex-col gap-3.5">
                <div className="hstack flex-wrap">
                  <Avatar name={m.name} me={isViewer} />
                  <h3 className="t-card min-w-0 flex-1 truncate">{first}</h3>
                  <Badge variant={isViewer ? 'open' : 'neutral'}>{isViewer ? 'You' : 'Can sign in'}</Badge>
                  {block === null && !householdLocked && (
                    <div className="has-[[data-confirming]]:basis-full">
                      <RemoveHousemate id={m.id} first={first} openCycleName={openCycleName} />
                    </div>
                  )}
                </div>
                <SaveForm action={updateHousemate} saveLabel={`Save ${first}'s details`} className="flex flex-1 flex-col gap-3.5">
                  <input type="hidden" name="id" value={m.id} />
                  <label className="field">
                    <span className="label">Name</span>
                    <input name="name" defaultValue={m.name} className="input w-full" required />
                  </label>
                  <label className="field">
                    <span className="label">Email</span>
                    <input name="email" type="email" defaultValue={m.email} className="input w-full" required />
                    {isViewer && (
                      <span className="help">
                        If you change this, sign in again with the new address before saving anything else.
                      </span>
                    )}
                  </label>
                  <div className="field">
                    <label className="field">
                      <span className="label">Venmo username</span>
                      <input name="venmoUsername" defaultValue={m.venmoUsername ?? ''} placeholder="username" className="input w-full" />
                    </label>
                    {!m.venmoUsername && (
                      <p className="help text-status-unpaid">Add a Venmo username so {first} can be sent payment requests</p>
                    )}
                  </div>
                  {block === 'personal-bill-open' && billedIn && !householdLocked && (
                    <p className="help">
                      {first} can’t be removed yet: they have a personal bill in {cycleName(billedIn.cycleLabel)}. Finalize
                      that cycle or delete the bill first.
                    </p>
                  )}
                </SaveForm>
              </Card>
            )
          })}
          {householdLocked ? (
            <div className="well col-span-full flex items-start gap-3 px-5 py-3.5 max-rail:p-4" role="note">
              <Lock className="ic c-3 mt-0.5" />
              <p className="t-sm c-2 min-w-0 flex-1">
                Inviting and removing housemates is paused. {unfrozen.length === 1 ? 'One imported cycle is' : `${unfrozen.length} imported cycles are`}{' '}
                still estimated from today’s housemates, so a change would rewrite {unfrozen.length === 1 ? 'it' : 'them'}. Run{' '}
                <code className="num">npm run freeze:imported -- --write</code> once to store {unfrozen.length === 1 ? 'it' : 'them'}.
              </p>
            </div>
          ) : (
            <InviteCard openCycleName={openCycleName} />
          )}
        </div>
      </section>

      <section id="utilities" className="mt-3 flex scroll-mt-6 flex-col gap-3.5">
        <div>
          <h2 className="t-section">Utilities</h2>
          <p className="t-sm c-2 mt-0.5">
            How each bill is split. A utility with a fixed amount has its bill added when a cycle starts.
          </p>
        </div>
        <Card flush>
          <div className="rows">
            {utils.map(u => (
              <UtilityRow
                key={u.id}
                utility={{
                  id: u.id,
                  name: u.name,
                  splitMethod: u.splitMethod,
                  owner: u.ownerId != null ? firstNameOf(u.ownerId) : null,
                  deductFrom: utils.find(t => t.id === u.deductFromUtilityId)?.name ?? null,
                  portalUrl: u.portalUrl,
                  fixedAmountCents: u.fixedAmountCents,
                  intervalMonths: u.intervalMonths,
                  retired: isRetiredUtility(u, activeIds),
                }}
              />
            ))}
          </div>
          <AddUtility people={mates.map(m => ({ id: m.id, first: m.name.split(' ')[0] }))} />
        </Card>
      </section>

      {viewer && (
        <section id="account" className="mt-3 flex scroll-mt-6 flex-col gap-3.5">
          <h2 className="t-section">Account</h2>
          <Card className="hstack max-rail:flex-wrap">
            <Avatar name={viewer.firstName} me />
            <div className="min-w-0 flex-1">
              <div className="t-strong truncate">{viewer.housemate?.name ?? viewer.firstName}</div>
              <div className="t-cap c-2 break-words">{viewer.email} · signed in with Google</div>
            </div>
            <form action={signOutAction} className="max-rail:mt-1 max-rail:w-full">
              <SubmitButton className="btn glassy max-rail:w-full" pendingLabel="Signing out…">
                <LogOut className="ic s16" />
                Sign out
              </SubmitButton>
            </form>
          </Card>
        </section>
      )}
    </div>
  )
}

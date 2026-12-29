import { Lock, LogOut } from 'lucide-react'
import { SubmitButton } from '@/components/ui/submit-button'
import { AddUtility } from '@/components/settings/add-utility'
import { InviteCard } from '@/components/settings/invite-card'
import { HousemateRow } from '@/components/settings/housemate-row'
import { SectionNav } from '@/components/settings/section-nav'
import { UtilityRow } from '@/components/settings/utility-row'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { signOutAction } from '@/lib/actions/auth'
import { cycleName } from '@/lib/cycle-month'
import { isRetiredUtility, removalBlock } from '@/lib/household'
import {
  getOpenCycle, listAllHousemates, listHousemates, listOpenPersonalBills, listUnfrozenImportedCycles, listUtilities,
} from '@/lib/queries'
import { getViewer } from '@/lib/viewer'

export const dynamic = 'force-dynamic'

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

  const sections = [
    { id: 'housemates' as const, label: 'Housemates', count: mates.length },
    { id: 'utilities' as const, label: 'Utilities', count: utils.length },
    ...(viewer ? [{ id: 'account' as const, label: 'Account' }] : []),
  ]

  return (
    <div className="page narrow">
      <PageHeader title="Settings" sub="Housemates, utilities and your account" />

      <div className="flex items-start gap-6 max-wide:flex-col max-wide:items-stretch">
        <SectionNav sections={sections} />

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <section id="housemates" className="flex scroll-mt-6 flex-col gap-3">
            <div>
              <h2 className="t-section">Housemates</h2>
              <p className="c-2 mt-0.5">Email controls who can sign in. The Venmo username powers request links.</p>
            </div>
            <Card flush className="@container">
              <div className="th hidden border-t-0 @[640px]:flex" aria-hidden="true">
                <span className="flex-1">Name</span>
                <span className="w-52">Sign-in email</span>
                <span className="w-36">Venmo</span>
                <span className="w-16" />
              </div>
              <div className="rows @[640px]:border-t @[640px]:border-line">
                {mates.map(m => {
                  const block = removalBlock({
                    targetId: m.id,
                    viewerId: viewer?.housemate?.id ?? null,
                    activeIds: mates.map(h => h.id),
                    ownersBilledInOpenCycles: personalBills.map(b => b.ownerId),
                  })
                  const billedIn = personalBills.find(b => b.ownerId === m.id)
                  return (
                    <HousemateRow
                      key={m.id}
                      openCycleName={openCycleName}
                      housemate={{
                        id: m.id,
                        name: m.name,
                        email: m.email,
                        venmoUsername: m.venmoUsername,
                        isViewer: m.id === viewer?.housemate?.id,
                        removable: block === null && !householdLocked,
                        billedIn: block === 'personal-bill-open' && billedIn && !householdLocked
                          ? cycleName(billedIn.cycleLabel)
                          : null,
                      }}
                    />
                  )
                })}
              </div>
              {!householdLocked && <InviteCard />}
            </Card>
            {householdLocked ? (
              <div className="well flex items-start gap-3 px-5 py-3.5 max-desk:p-4" role="note">
                <Lock className="ic c-3 mt-0.5" />
                <p className="c-2 min-w-0 flex-1">
                  Inviting and removing housemates is paused. {unfrozen.length === 1 ? 'One imported cycle is' : `${unfrozen.length} imported cycles are`}{' '}
                  still estimated from today’s housemates, so a change would rewrite {unfrozen.length === 1 ? 'it' : 'them'}. Run{' '}
                  <code className="num">npm run freeze:imported -- --write</code> once to store {unfrozen.length === 1 ? 'it' : 'them'}.
                </p>
              </div>
            ) : (
              openCycleName && (
                <p className="help px-1">
                  {openCycleName} is open, so a new housemate joins its split right away. If they moved in part-way
                  through, mark the earlier days as away in Absences.
                </p>
              )
            )}
          </section>

          <section id="utilities" className="flex scroll-mt-6 flex-col gap-3">
            <AddUtility people={mates.map(m => ({ id: m.id, first: m.name.split(' ')[0] }))}>
              <Card flush className="@container">
                <div className="th hidden border-t-0 @[640px]:flex" aria-hidden="true">
                  <span className="w-[30px]" />
                  <span className="flex-1">Utility</span>
                  <span className="w-32">Split</span>
                  <span className="w-16">Amount</span>
                  <span className="w-24">Billed</span>
                  <span className="w-14">Portal</span>
                  <span className="w-16" />
                </div>
                <div className="rows @[640px]:border-t @[640px]:border-line">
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
              </Card>
            </AddUtility>
          </section>

          {viewer && (
            <section id="account" className="flex scroll-mt-6 flex-col gap-3">
              <h2 className="t-section">Account</h2>
              <Card className="hstack px-5 py-3.5 max-desk:flex-wrap">
                <Avatar name={viewer.firstName} me />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{viewer.housemate?.name ?? viewer.firstName}</div>
                  <div className="t-cap c-2 break-words">{viewer.email} · signed in with Google</div>
                </div>
                <form action={signOutAction} className="max-desk:mt-1 max-desk:w-full">
                  <SubmitButton className="btn max-desk:w-full" pendingLabel="Signing out…">
                    <LogOut className="ic s14" />
                    Sign out
                  </SubmitButton>
                </form>
              </Card>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

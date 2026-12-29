import { ArrowRight, CircleAlert } from 'lucide-react'
import { signIn } from '@/auth'
import { SigninArt } from '@/components/signin-art'
import { LeafLogo } from '@/components/ui/leaf-logo'

// Auth.js lands here with ?error=… when a sign-in does not go through.
const REFUSED = {
  title: 'That Google account isn’t on the invite list.',
  body: (
    <>
      It can’t sign in yet. Ask a housemate to set it as your email in <span className="whitespace-nowrap">Settings → Housemates</span>,
      then try again.
    </>
  ),
  action: 'Try a different account',
}

const FAILED = {
  title: 'Sign-in didn’t finish.',
  body: 'Google sign-in stopped before it completed. Try again.',
  action: 'Try again',
}

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const refused = error === 'AccessDenied'
  const notice = !error ? null : refused ? REFUSED : FAILED

  return (
    <main className="relative z-[1] grid min-h-dvh grid-cols-2 max-rail:block max-rail:min-h-0">
      <SigninArt />
      <div className="flex items-center py-16 pl-12 pr-16 max-rail:px-6 max-rail:pb-10 max-rail:pt-5">
        <div className="flex w-full max-w-[420px] flex-col items-start gap-5 max-rail:max-w-none max-rail:gap-4">
          <LeafLogo size={52} />
          <h1 className="text-balance text-[44px] font-semibold leading-[48px] tracking-[-0.02em] max-rail:text-[38px] max-rail:leading-[42px]">
            Split the bills, keep the peace.
          </h1>
          <p className="c-2 text-base leading-6">
            Greenleaf tracks your household&apos;s utilities, prorates for time away, and settles everyone up over Venmo.
          </p>
          {notice && (
            <div className="glass flex gap-3 rounded-lg border-status-danger p-4" role="alert">
              <CircleAlert className="ic s20 mt-px text-status-danger" />
              <div>
                <div className="t-strong text-balance">{notice.title}</div>
                <p className="t-sm c-2 mt-1 text-balance">{notice.body}</p>
              </div>
            </div>
          )}
          <form
            className="max-rail:w-full"
            action={async () => {
              'use server'
              // Without the chooser, Google silently reuses the account that was just refused.
              await signIn('google', { redirectTo: '/' }, refused ? { prompt: 'select_account' } : undefined)
            }}
          >
            <button type="submit" className="btn primary mt-1 px-7 py-3.5 text-[15px] max-rail:w-full">
              {notice?.action ?? 'Continue with Google'}
              <ArrowRight className="ic s16" />
            </button>
          </form>
          <p className="t-cap c-3">Invite-only. A housemate sets your sign-in email in Settings.</p>
        </div>
      </div>
    </main>
  )
}

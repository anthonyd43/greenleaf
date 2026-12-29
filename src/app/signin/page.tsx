import { CircleAlert, CircleCheck, Lock } from 'lucide-react'
import { signIn } from '@/auth'
import { SigninArt } from '@/components/signin-art'
import { LeafLogo } from '@/components/ui/leaf-logo'

// Auth.js lands here with ?error=… when a sign-in does not go through.
const REFUSED = {
  title: 'That Google account isn’t on the invite list.',
  body: (
    <>
      It can’t sign in yet. Ask a housemate to invite this email in <span className="whitespace-nowrap">Settings → Housemates</span>,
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

const POINTS = [
  ['Prorated by days home', 'Away for a week? You pay for a week less.'],
  ['One-tap Venmo requests', 'Amount and note are filled in for you.'],
  ['Frozen once finalized', 'Past dues never shift after the fact.'],
]

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  )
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
    <main className="grid min-h-dvh grid-cols-[minmax(0,5fr)_minmax(0,7fr)] max-desk:grid-cols-1">
      <div className="flex flex-col justify-between gap-10 px-16 py-10 max-wide:px-10 max-desk:justify-start max-desk:gap-8 max-desk:px-6 max-desk:py-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <LeafLogo size={26} />
          Greenleaf
        </div>
        <div className="flex w-full max-w-md flex-col gap-6 self-center">
          <div className="flex flex-col gap-4">
            <span className="t-over c-accent">Household utilities, split fairly</span>
            <h1 className="t-hero text-balance tracking-[-0.035em]">Split the bills, keep the peace.</h1>
            <p className="c-2 text-base leading-6">
              Greenleaf tracks your household’s utilities, prorates for time away, and settles everyone up over Venmo.
            </p>
          </div>
          {notice && (
            <div className="card wn flex gap-3 p-4" role="alert">
              <CircleAlert className="ic s20 c-warn mt-px" />
              <div>
                <div className="font-medium text-balance">{notice.title}</div>
                <p className="c-2 mt-1 text-balance">{notice.body}</p>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-3">
            <form
              action={async () => {
                'use server'
                // Without the chooser, Google silently reuses the account that was just refused.
                await signIn('google', { redirectTo: '/' }, refused ? { prompt: 'select_account' } : undefined)
              }}
            >
              <button type="submit" className="gbtn">
                <GoogleMark />
                {notice?.action ?? 'Continue with Google'}
              </button>
            </form>
            <p className="t-cap c-3 flex items-center gap-1.5">
              <Lock className="ic s12" aria-hidden="true" />
              Invite-only. A housemate sets your sign-in email in Settings.
            </p>
          </div>
          <ul className="flex flex-col gap-3 border-t border-line pt-5">
            {POINTS.map(([title, detail]) => (
              <li key={title} className="flex items-start gap-2.5">
                <CircleCheck className="ic c-accent mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium">{title}</div>
                  <div className="c-2">{detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        {/* Balances the brand row, so the column stays centred. */}
        <span className="max-desk:hidden" />
      </div>
      <SigninArt />
    </main>
  )
}

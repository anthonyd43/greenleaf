import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

const SHARES = [
  { name: 'You', amount: '$132.70', weight: 133 },
  { name: 'Jonah', amount: '$89.17', weight: 89 },
  { name: 'Priya', amount: '$101.10', weight: 101 },
  { name: 'Leo', amount: '$108.54', weight: 109 },
]

const DUES = [
  { name: 'Jonah', state: 'paid', label: 'Paid', amount: '$85.81' },
  { name: 'Priya', state: 'requested', label: 'Requested', amount: '$94.84' },
  { name: 'Leo', state: 'unpaid', label: 'Unpaid', amount: '$114.59' },
] as const

/** A picture of the app with invented figures. */
export function SigninArt() {
  return (
    <div
      className="well flex items-center justify-center rounded-none bg-[radial-gradient(900px_560px_at_75%_0%,var(--ac-bg),transparent_62%),radial-gradient(700px_480px_at_10%_100%,var(--info-bg),transparent_60%)] p-14 max-desk:hidden"
      aria-hidden="true"
    >
      <div className="flex w-full max-w-[520px] flex-col gap-4">
        <div className="card hl flex flex-col gap-4 p-6">
          <div className="between">
            <span className="t-over">Your share</span>
            <Badge variant="open">Open</Badge>
          </div>
          <div>
            <div className="t-hero">$132.70</div>
            <p className="c-2 mt-1.5">of $431.51 across four housemates</p>
          </div>
          <div className="split">
            {SHARES.map((s, i) => (
              <i key={s.name} className={i === 0 ? 'me' : undefined} style={{ flex: s.weight }} />
            ))}
          </div>
          <div className="t-cap flex flex-wrap gap-4">
            {SHARES.map((s, i) => (
              <span key={s.name} className="flex items-center gap-1.5">
                <span className={i === 0 ? 'dot me' : 'dot'} />
                <span className="c-2">{s.name}</span>
                <span className="num font-medium">{s.amount}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="card flush">
          <div className="card-h">
            <span className="t-card">Settle up</span>
            <span className="t-cap c-3 num">$85.81 of $418.98 collected</span>
          </div>
          <div className="rows border-t border-line">
            {DUES.map(d => (
              <div key={d.name} className="row">
                <Avatar name={d.name} size={28} />
                <span className="grow font-medium">{d.name}</span>
                <Badge variant={d.state}>{d.label}</Badge>
                <span className="money w-[72px] text-right">{d.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

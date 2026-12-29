import Link from 'next/link'
import { ArrowRight, AtSign, Banknote, CircleAlert, CircleCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'

const ICONS = {
  money: { icon: Banknote, tile: 'tile wn' },
  ready: { icon: CircleCheck, tile: 'tile ok' },
  blocked: { icon: CircleAlert, tile: 'tile wn' },
  venmo: { icon: AtSign, tile: 'tile info' },
}

export type AttentionItem = {
  kind: keyof typeof ICONS
  title: string
  detail: React.ReactNode
  href: string
  action: string
  /** The action's accessible name, when the visible word is not enough on its own. */
  actionLabel: string
}

/** What is waiting on somebody, most urgent first. The first item holds the page's primary action if `lead`. */
export function AttentionCard({ items, lead }: { items: AttentionItem[]; lead: boolean }) {
  return (
    <Card flush role="region" aria-label="Needs attention" className="flex flex-col">
      <div className="card-h">
        <div className="hstack gap-2">
          <h2 className="t-card">Needs attention</h2>
          {items.length > 0 && <span className="badge count plain">{items.length}</span>}
        </div>
      </div>
      <ul className="rows flex flex-1 flex-col border-t border-line">
        {items.length === 0 && <li className="row c-2 tall flex-1">Nothing needs attention.</li>}
        {items.map((item, i) => {
          const { icon: Icon, tile } = ICONS[item.kind]
          const primary = lead && i === 0
          return (
            <li key={`${item.href} ${item.title}`} className="row tall flex-1">
              <span className={tile} aria-hidden="true">
                <Icon className="ic" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{item.title}</div>
                <div className="t-cap c-2">{item.detail}</div>
              </div>
              <Link href={item.href} className={primary ? 'btn primary sm' : 'btn sm'} aria-label={item.actionLabel}>
                {item.action}
                {primary && <ArrowRight className="ic s14" aria-hidden="true" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

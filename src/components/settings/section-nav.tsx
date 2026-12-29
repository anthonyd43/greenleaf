'use client'

import { useState } from 'react'
import { User, Users, Zap } from 'lucide-react'

const ICONS = { housemates: Users, utilities: Zap, account: User }

export function SectionNav({ sections }: { sections: { id: keyof typeof ICONS; label: string; count?: number }[] }) {
  const [current, setCurrent] = useState(sections[0]?.id)
  return (
    <nav className="flex flex-wrap gap-1.5 wide:sticky wide:top-4 wide:w-44 wide:flex-none wide:flex-col" aria-label="Settings sections">
      {sections.map(s => {
        const Icon = ICONS[s.id]
        return (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-current={current === s.id}
            onClick={() => setCurrent(s.id)}
            className={current === s.id ? 'nav-item on max-desk:min-h-10' : 'nav-item max-desk:min-h-10'}
          >
            <Icon className="ic" aria-hidden="true" />
            {s.label}
            {s.count != null && <span className="t-cap c-3 num ml-auto max-desk:hidden">{s.count}</span>}
          </a>
        )
      })}
    </nav>
  )
}

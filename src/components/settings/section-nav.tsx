'use client'

import { useState } from 'react'

export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(sections[0]?.id)
  return (
    <nav className="chips" aria-label="Settings sections">
      {sections.map(s => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={current === s.id}
          onClick={() => setCurrent(s.id)}
          className={`chip max-rail:min-h-10 ${current === s.id ? 'on' : ''}`}
        >
          {s.label}
        </a>
      ))}
    </nav>
  )
}

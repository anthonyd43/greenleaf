import { Fragment } from 'react'
import { Check } from 'lucide-react'
import { CYCLE_STATUS, CYCLE_STEPS, type CycleStatus } from '@/lib/status'

export function CycleStepper({ status, wide = false }: { status: CycleStatus; wide?: boolean }) {
  const current = CYCLE_STEPS.indexOf(status)
  return (
    <div className={wide ? 'stepper wide' : 'stepper'} role="img" aria-label={`Cycle stage: ${CYCLE_STATUS[status].label.toLowerCase()}`}>
      {CYCLE_STEPS.map((stage, i) => (
        <Fragment key={stage}>
          {i > 0 && <span className="line" />}
          <span className={i < current ? 'step done' : i === current ? 'step now' : 'step'}>
            <span className="dot">{i < current && <Check className="size-2.5" strokeWidth={3} />}</span>
            <span className="lbl">{CYCLE_STATUS[stage].label}</span>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

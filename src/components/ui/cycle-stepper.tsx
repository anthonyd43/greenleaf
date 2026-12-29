import { Fragment } from 'react'
import { Check } from 'lucide-react'
import { CYCLE_STATUS, CYCLE_STEPS, type CycleStatus } from '@/lib/status'

/** The four stages of a cycle. Phones label only the current one. */
export function CycleStepper({ status }: { status: CycleStatus }) {
  const current = CYCLE_STATUS[status].step
  return (
    <div className="stepper" role="img" aria-label={`Cycle stage: ${CYCLE_STATUS[status].label.toLowerCase()}`}>
      {CYCLE_STEPS.map((stage, i) => (
        <Fragment key={stage}>
          {i > 0 && <span className="line" />}
          <span className={i < current ? 'step done' : i === current ? 'step now' : 'step'}>
            <span className="dot">{i < current && <Check className="ic s12" />}</span>
            <span className="lbl">{CYCLE_STATUS[stage].label}</span>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

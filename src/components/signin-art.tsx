import { Badge } from '@/components/ui/badge'

/** Decorative glass shapes around a sample share card. */
export function SigninArt() {
  return (
    <div
      className="relative overflow-hidden max-rail:h-[260px] max-rail:overflow-visible"
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-1/2 -ml-[300px] -mt-[320px] h-[640px] w-[600px] max-rail:-ml-[179px] max-rail:-mt-[130px] max-rail:h-[260px] max-rail:w-[358px]">
        <div className="glass absolute left-5 top-[60px] size-[400px] rounded-full max-rail:left-3.5 max-rail:top-6 max-rail:size-[200px]" />
        <div className="glass accent absolute left-[340px] top-2.5 size-[250px] rounded-[78%_14%_78%_14%] max-rail:left-[206px] max-rail:top-4 max-rail:size-[130px]" />
        <div className="glass absolute left-[270px] top-[300px] size-[300px] rounded-full max-rail:left-[184px] max-rail:top-28 max-rail:size-[140px]" />
        <div className="glass absolute left-[60px] top-[440px] size-[150px] rounded-[78%_14%_78%_14%] bg-glass-accent max-rail:left-[22px] max-rail:top-[184px] max-rail:size-[68px]" />
        <div className="glass raised absolute left-[150px] top-[270px] w-[280px] p-5 [background:linear-gradient(var(--glass-raised),var(--glass-raised)),var(--glass-well)] max-rail:left-[77px] max-rail:top-[84px] max-rail:w-[204px] max-rail:p-4">
          <div className="between">
            <span className="t-sm">Your share</span>
            <Badge variant="open">Open</Badge>
          </div>
          <div className="money hero mt-2 text-[40px] leading-[44px] max-rail:text-[30px] max-rail:leading-[34px]">
            $132.68
          </div>
        </div>
      </div>
    </div>
  )
}

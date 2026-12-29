import { Badge } from '@/components/ui/badge'

export function SigninArt() {
  return (
    <div
      className="relative overflow-hidden max-desk:h-[260px] max-desk:overflow-visible"
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-1/2 -ml-[300px] -mt-[320px] h-[640px] w-[600px] max-desk:-ml-[179px] max-desk:-mt-[130px] max-desk:h-[260px] max-desk:w-[358px]">
        <div className="glass absolute left-5 top-[60px] size-[400px] rounded-full max-desk:left-3.5 max-desk:top-6 max-desk:size-[200px]" />
        <div className="glass accent absolute left-[340px] top-2.5 size-[250px] rounded-[78%_14%_78%_14%] max-desk:left-[206px] max-desk:top-4 max-desk:size-[130px]" />
        <div className="glass absolute left-[270px] top-[300px] size-[300px] rounded-full max-desk:left-[184px] max-desk:top-28 max-desk:size-[140px]" />
        <div className="glass absolute left-[60px] top-[440px] size-[150px] rounded-[78%_14%_78%_14%] bg-glass-accent max-desk:left-[22px] max-desk:top-[184px] max-desk:size-[68px]" />
        <div className="glass raised absolute left-[150px] top-[270px] w-[280px] p-5 [background:linear-gradient(var(--glass-raised),var(--glass-raised)),var(--glass-well)] max-desk:left-[77px] max-desk:top-[84px] max-desk:w-[204px] max-desk:p-4">
          <div className="between">
            <span className="t-sm">Your share</span>
            <Badge variant="open">Open</Badge>
          </div>
          <div className="money hero mt-2 text-[40px] leading-[44px] max-desk:text-[30px] max-desk:leading-[34px]">
            $132.68
          </div>
        </div>
      </div>
    </div>
  )
}

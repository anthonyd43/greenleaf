export function PageHeader({
  crumb,
  title,
  badge,
  sub,
  action,
}: {
  crumb?: React.ReactNode
  title: string
  badge?: React.ReactNode
  sub?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="page-h">
      <div className="min-w-0">
        {crumb}
        <div className="hstack wrap gap-x-2.5 gap-y-1">
          <h1 className="t-title">{title}</h1>
          {badge}
        </div>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {action && <div className="min-w-0">{action}</div>}
    </div>
  )
}

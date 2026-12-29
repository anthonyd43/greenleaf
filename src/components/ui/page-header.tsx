export function PageHeader({
  title,
  sub,
  action,
}: {
  title: string
  sub?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="page-h">
      <div>
        <h1 className="t-title">{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {action && <div className="min-w-0">{action}</div>}
    </div>
  )
}

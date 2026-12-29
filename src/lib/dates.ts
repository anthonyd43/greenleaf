const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const UNKNOWN = '—'

type Parts = { year: number; month: number; day: number }

function parse(iso: string | null | undefined): Parts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '')
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  // Day 0 of the next month is the last day of this one.
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) return null
  return { year, month, day }
}

function short({ month, day }: Parts): string {
  return `${MONTHS[month - 1].slice(0, 3)} ${day}`
}

function withYear(parts: Parts): string {
  return `${short(parts)}, ${parts.year}`
}

export function formatDay(iso: string | null | undefined): string {
  const parts = parse(iso)
  return parts ? short(parts) : UNKNOWN
}

export function formatDayWithYear(iso: string | null | undefined): string {
  const parts = parse(iso)
  return parts ? withYear(parts) : UNKNOWN
}

export function formatRange(start: string | null | undefined, end: string | null | undefined): string {
  const from = parse(start)
  const to = parse(end)
  if (!from || !to) return UNKNOWN
  if (from.year !== to.year) return `${withYear(from)} – ${withYear(to)}`
  if (from.month !== to.month || from.day > to.day) return `${short(from)} – ${short(to)}`
  return from.day === to.day ? short(from) : `${short(from)} – ${to.day}`
}

export function formatMonth(month: string | null | undefined): string {
  const parts = parse(month ? `${month}-01` : null)
  return parts ? `${MONTHS[parts.month - 1]} ${parts.year}` : UNKNOWN
}

/** 'YYYY-MM-DD' on the clock of wherever this runs. In the browser that is the viewer's date. */
export function localIsoDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

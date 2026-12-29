import { afterEach, expect, test } from 'vitest'
import { formatDay, formatDayWithYear, formatMonth, formatRange, localIsoDate } from '@/lib/dates'

test('formats a day with and without its year', () => {
  expect(formatDay('2026-12-22')).toBe('Dec 22')
  expect(formatDay('2026-01-01')).toBe('Jan 1')
  expect(formatDayWithYear('2026-12-22')).toBe('Dec 22, 2026')
})

test('collapses a range to what differs', () => {
  expect(formatRange('2026-12-01', '2026-12-31')).toBe('Dec 1 – 31')
  expect(formatRange('2026-11-28', '2026-12-27')).toBe('Nov 28 – Dec 27')
  expect(formatRange('2026-12-28', '2027-01-03')).toBe('Dec 28, 2026 – Jan 3, 2027')
  expect(formatRange('2026-12-05', '2026-12-05')).toBe('Dec 5')
})

test('writes out a backwards range in full', () => {
  expect(formatRange('2026-12-10', '2026-12-02')).toBe('Dec 10 – Dec 2')
})

test('formats a month', () => {
  expect(formatMonth('2027-01')).toBe('January 2027')
})

test.each([null, undefined, '', 'Dec 2026', '2026-12', '2026-13-01', '2026-02-29', '2026-12-32', '2026-12-22T00:00'])(
  'falls back for %j',
  bad => {
    expect(formatDay(bad)).toBe('—')
    expect(formatDayWithYear(bad)).toBe('—')
    expect(formatRange(bad, '2026-12-31')).toBe('—')
    expect(formatRange('2026-12-01', bad)).toBe('—')
  },
)

test('accepts a leap day', () => {
  expect(formatDay('2028-02-29')).toBe('Feb 29')
})

const systemZone = process.env.TZ
afterEach(() => {
  if (systemZone === undefined) delete process.env.TZ
  else process.env.TZ = systemZone
})

test('gives the date on the local clock, not the UTC one', () => {
  const eveningInCalifornia = new Date('2026-12-29T04:30:00Z')
  process.env.TZ = 'America/Los_Angeles'
  expect(localIsoDate(eveningInCalifornia)).toBe('2026-12-28')
  process.env.TZ = 'Asia/Tokyo'
  expect(localIsoDate(eveningInCalifornia)).toBe('2026-12-29')
  expect(localIsoDate(new Date('2026-03-04T20:00:00Z'))).toBe('2026-03-05')
})

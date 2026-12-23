const SHORT_MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function todayIso(now = new Date()): string {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Resolves the next upcoming calendar date matching `targetWeekday` (0=Sun..6=Sat)
 * strictly after `baseIso` (e.g. Fri 2026-12-18 + Wed(3) -> 2026-12-23).
 */
export function nextWeekday(baseIso: string, targetWeekday: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`)
  const delta = (targetWeekday - d.getUTCDay() + 7) % 7 || 7
  return addDays(baseIso, delta)
}

export const meetingDate = todayIso()
export const nextMeetingDate = addDays(meetingDate, 3)
export const upcomingHorizonEnd = addDays(meetingDate, 7)

export function formatShortMeetingDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${SHORT_MONTHS[m - 1]} ${y}`
}

export function formatDayMonth(iso: string): string {
  const sameYear = iso.slice(0, 4) === meetingDate.slice(0, 4)
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  })
}

export function formatDateRange(startIso: string, endIso: string): string {
  const [startYear, startMonth, startDay] = startIso.split('-').map(Number)
  const [endYear, endMonth] = endIso.split('-').map(Number)
  if (startYear === endYear && startMonth === endMonth) {
    return `${startDay}–${formatDayMonth(endIso)}`
  }
  return `${formatDayMonth(startIso)} – ${formatDayMonth(endIso)}`
}

export const meetingDateShort = formatShortMeetingDate(meetingDate)
export const meetingDayMonth = formatDayMonth(meetingDate)
export const nextMeetingDayMonth = formatDayMonth(nextMeetingDate)
export const meetingRangeLabel = formatDateRange(meetingDate, nextMeetingDate)

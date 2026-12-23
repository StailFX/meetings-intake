import { formatUtcOffset, getTimeZoneOptions, timeZoneOffsetMinutes, type ComboboxOption } from '@replica/ui'

export const meetingZoneCache = new Map<string, ComboboxOption[]>()

export function quickMeetingZoneOption(tz: string, meetingDate: string): ComboboxOption {
  const offset = timeZoneOffsetMinutes(tz, new Date(meetingDate + 'T12:00:00Z'))
  const off = formatUtcOffset(offset)
  const display = tz === 'Europe/Moscow' ? 'Москва' : tz.replace(/_/g, ' ')
  return {
    value: tz,
    label: `${display} (${off})`,
    keywords: [off, off.replace('−', '-'), tz.split('/').pop() ?? tz],
  }
}

export function loadMeetingZoneOptions(meetingDate: string): ComboboxOption[] {
  const cached = meetingZoneCache.get(meetingDate)
  if (cached) return cached
  const options = getTimeZoneOptions(new Date(meetingDate + 'T12:00:00Z')).map((option) =>
    option.value === 'Europe/Moscow' ? { ...option, label: option.label.replace('Europe/Moscow', 'Москва') } : option,
  )
  meetingZoneCache.set(meetingDate, options)
  return options
}

import { formatUtcOffset, getTimeZoneOptions, timeZoneOffsetMinutes, type ComboboxOption } from '@replica/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'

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

export function useMeetingZones(meetingDate: string, timeZone: string) {
  const [zonesReadyDate, setZonesReadyDate] = useState<string | null>(() =>
    meetingZoneCache.has(meetingDate) ? meetingDate : null,
  )

  const hydrateZones = useCallback(() => {
    if (meetingZoneCache.has(meetingDate)) {
      if (zonesReadyDate !== meetingDate) setZonesReadyDate(meetingDate)
      return
    }
    loadMeetingZoneOptions(meetingDate)
    setZonesReadyDate(meetingDate)
  }, [meetingDate, zonesReadyDate])

  useEffect(() => {
    if (meetingZoneCache.has(meetingDate)) return
    let cancelled = false
    const warm = () => {
      if (cancelled) return
      loadMeetingZoneOptions(meetingDate)
      setZonesReadyDate(meetingDate)
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(warm, { timeout: 600 })
      return () => {
        cancelled = true
        win.cancelIdleCallback?.(id)
      }
    }
    const timer = setTimeout(warm, 320)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [meetingDate])

  const zones = useMemo(() => {
    const cached = zonesReadyDate === meetingDate ? meetingZoneCache.get(meetingDate) : undefined
    const options = cached ?? [quickMeetingZoneOption(timeZone, meetingDate)]
    return options.some((option) => option.value === timeZone)
      ? options
      : [quickMeetingZoneOption(timeZone, meetingDate), ...options]
  }, [meetingDate, timeZone, zonesReadyDate])

  return { zones, hydrateZones }
}

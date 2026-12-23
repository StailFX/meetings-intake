import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadMeetingZoneOptions, meetingZoneCache, quickMeetingZoneOption } from '../model/zones'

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
    if (meetingZoneCache.has(meetingDate)) {
      setZonesReadyDate((prev) => (prev === meetingDate ? prev : meetingDate))
      return
    }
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
      return () => { cancelled = true; win.cancelIdleCallback?.(id) }
    }
    const timer = setTimeout(warm, 320)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [meetingDate])

  const zones = useMemo(() => {
    const cached = meetingZoneCache.get(meetingDate)
    const options = cached ?? [quickMeetingZoneOption(timeZone, meetingDate)]
    return options.some((option) => option.value === timeZone)
      ? options
      : [quickMeetingZoneOption(timeZone, meetingDate), ...options]
  }, [meetingDate, timeZone, zonesReadyDate])

  return { zones, hydrateZones }
}

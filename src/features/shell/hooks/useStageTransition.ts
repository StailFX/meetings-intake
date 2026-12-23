import { useEffect, useRef, useState } from 'react'
import type { ApiServices, Identity } from '../../../apiClient'
import { prefersReducedMotion } from '../model/guestRoute'
import { parseRoute, viewTransitionKey } from '../model/navConfig'
import { prewarmNextSection } from '../model/prewarm'
import type { ParsedRoute, RemoteSlotConfig, ShellCaches } from '../model/types'

export function useStageTransition({
  locationPath,
  currentSearch,
  parsed,
  account,
  canViewTeam,
  writable,
  agendaEnabled,
  sessionKind,
  apiBaseUrl,
  services,
  caches,
  buildRemoteConfig,
}: {
  locationPath: string
  currentSearch: string
  parsed: ParsedRoute
  account: Identity | null
  canViewTeam: boolean
  writable: boolean
  agendaEnabled: boolean
  sessionKind: string
  apiBaseUrl: string
  services: ApiServices
  caches: ShellCaches
  buildRemoteConfig: (target: ParsedRoute, search?: string) => RemoteSlotConfig | null
}) {
  const [displayedPath, setDisplayedPath] = useState(locationPath)
  const [stageLeaving, setStageLeaving] = useState(false)
  const [subviewTransition, setSubviewTransition] = useState(false)

  const displayedUrl = new URL(displayedPath, location.origin)
  const displayedHome = displayedUrl.pathname === '/'
  const displayedAccess = displayedUrl.pathname === '/login' || displayedUrl.pathname === '/register'
  const displayedRequested = parseRoute(account && (displayedHome || displayedAccess) ? '/meetings' : displayedUrl.pathname)
  const displayedParsed = displayedRequested.section === 'team' && !canViewTeam
    ? parseRoute('/meetings')
    : displayedRequested

  const buildRemoteConfigRef = useRef(buildRemoteConfig)
  buildRemoteConfigRef.current = buildRemoteConfig
  const parsedRef = useRef(parsed)
  parsedRef.current = parsed

  const parsedId = parsed.section === 'agenda' ? parsed.id : undefined
  const parsedMeetingId = 'meetingId' in parsed ? parsed.meetingId : undefined
  const nextViewKey = viewTransitionKey(parsed)
  const displayedViewKey = viewTransitionKey(displayedParsed)
  const { remoteWarmCache } = caches

  useEffect(() => {
    if (locationPath === displayedPath) { setStageLeaving(false); return }
    const sameSection = parsed.section === displayedParsed.section
    const sameView = nextViewKey === displayedViewKey
    if (prefersReducedMotion() || sameView || sessionKind === 'login') {
      setStageLeaving(false)
      setSubviewTransition(false)
      setDisplayedPath(locationPath)
      if (!sameSection) window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }

    const nextRemote = buildRemoteConfigRef.current(parsedRef.current, currentSearch)
    const prewarmedSlot = prewarmNextSection({
      parsed: parsedRef.current, sameSection, nextRemote, canViewTeam, writable, agendaEnabled, apiBaseUrl, services, caches,
    })

    setSubviewTransition(sameSection)
    setStageLeaving(true)
    let committed = false
    const timer = window.setTimeout(() => {
      committed = true
      window.scrollTo({ top: 0, behavior: 'auto' })
      setDisplayedPath(locationPath)
      setStageLeaving(false)
    }, sameSection ? 120 : 165)

    return () => {
      window.clearTimeout(timer)
      if (!committed && prewarmedSlot) {
        const pending = remoteWarmCache.entries.get(prewarmedSlot)
        if (pending && !pending.attached) remoteWarmCache.evict(prewarmedSlot)
      }
    }
  }, [
    locationPath, displayedPath, currentSearch, parsed.section, parsed.route, parsedId, parsedMeetingId, nextViewKey,
    displayedViewKey, displayedParsed.section, sessionKind, account?.role, apiBaseUrl,
    canViewTeam, writable, agendaEnabled, services, caches, remoteWarmCache,
  ])

  return { displayedUrl, displayedParsed, displayedViewKey, stageLeaving, subviewTransition }
}

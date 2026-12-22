import { useEffect, useRef, useState } from 'react'
import { prewarmAgendas } from '../AgendaScreen'
import type { ApiServices, Identity } from '../apiClient'
import { prewarmMeetings } from '../MeetingImportScreen'
import { sandbox } from '../releaseRuntime'
import { prewarmRemoteSlot } from '../RemoteSlot'
import { prewarmSources } from '../SourcesScreen'
import { prewarmTeamMembers } from '../Team'
import { parseRoute, viewTransitionKey } from './navConfig'
import type { ParsedRoute, RemoteSlotConfig, ShellCaches } from './types'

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
  const { remoteWarmCache, teamCache, agendaCache, sourcesCache, meetingDraft } = caches

  useEffect(() => {
    if (locationPath === displayedPath) {
      setStageLeaving(false)
      return
    }
    const reduced =
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sameSection = parsed.section === displayedParsed.section
    const sameView = nextViewKey === displayedViewKey
    if (reduced || sameView || sessionKind === 'login') {
      setStageLeaving(false)
      setSubviewTransition(false)
      setDisplayedPath(locationPath)
      if (!sameSection) window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }

    const nextRemote = buildRemoteConfigRef.current(parsedRef.current, currentSearch)
    let prewarmedSlot: string | undefined
    if (nextRemote) {
      if (!sameSection) {
        const existing = remoteWarmCache.entries.get(nextRemote.cacheSlot)
        const nextSig = `${nextRemote.url}\0${nextRemote.mountKey}`
        const isFreshPrewarm = !existing || existing.signature !== nextSig || Boolean(existing.error)
        prewarmRemoteSlot(remoteWarmCache, nextRemote)
        if (isFreshPrewarm) prewarmedSlot = nextRemote.cacheSlot
      }
    } else if (parsed.section === 'team' && canViewTeam && !teamCache.members) {
      void prewarmTeamMembers(teamCache, apiBaseUrl)
    } else if (parsed.section === 'agenda' && writable && agendaEnabled && !parsedId && !agendaCache.agendas) {
      void prewarmAgendas(agendaCache, services)
    } else if (
      (parsed.section === 'sources' || (parsed.section === 'meetings' && !writable)) &&
      !parsedMeetingId &&
      !sourcesCache.meetings
    ) {
      void prewarmSources(sourcesCache, services)
    } else if (parsed.section === 'meetings' && writable && !parsedMeetingId && (!meetingDraft.meetings || !meetingDraft.loadedAt)) {
      void prewarmMeetings(meetingDraft, !sandbox)
    }

    const isSubview = sameSection
    setSubviewTransition(isSubview)
    setStageLeaving(true)
    let committed = false
    const timer = window.setTimeout(() => {
      committed = true
      window.scrollTo({ top: 0, behavior: 'auto' })
      setDisplayedPath(locationPath)
      setStageLeaving(false)
    }, isSubview ? 120 : 165)

    return () => {
      window.clearTimeout(timer)
      if (!committed && prewarmedSlot) {
        const pending = remoteWarmCache.entries.get(prewarmedSlot)
        if (pending && !pending.attached) remoteWarmCache.evict(prewarmedSlot)
      }
    }
  }, [
    locationPath, displayedPath, currentSearch, parsed.section, parsed.route, parsedId, parsedMeetingId,
    nextViewKey, displayedViewKey, displayedParsed.section, sessionKind, account?.role, apiBaseUrl,
    canViewTeam, writable, agendaEnabled, services, remoteWarmCache, teamCache, agendaCache, sourcesCache, meetingDraft,
  ])

  return { displayedUrl, displayedParsed, displayedViewKey, stageLeaving, subviewTransition }
}

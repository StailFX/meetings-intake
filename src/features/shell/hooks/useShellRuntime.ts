import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { AgendaCache } from '../../../AgendaScreen'
import { createApiServices, type Identity } from '../../../apiClient'
import type { Session } from '../../../GuestAccess'
import type { MeetingDraft } from '../../../MeetingImportScreen'
import { sandbox } from '../../../releaseRuntime'
import { createRemoteWarmCache } from '../../../RemoteSlot'
import { createSandboxServices } from '../../../sandboxServices'
import type { SourcesCache } from '../../../SourcesScreen'
import { DEFAULT_ROLES, ROLE_KEY, setActor, setRoles, setToast, useWorkspaceDispatch } from '../../../store'
import type { TeamCache } from '../../../Team'
import type { ShellCaches } from '../model/types'

export function useShellRuntime({
  session,
  account,
  actor,
  apiBaseUrl,
}: {
  session: Session
  account: Identity | null
  actor: string
  apiBaseUrl: string
}) {
  const dispatch = useWorkspaceDispatch()
  const sessionKind = typeof session === 'string' ? session : 'authenticated'
  const sessionScopeKey = JSON.stringify([
    account?.team.id ?? null,
    account?.user.id ?? null,
    account?.role ?? null,
    actor,
    Boolean(sandbox),
    apiBaseUrl,
  ])

  // Only keep unsaved draft and warm caches while this exact identity owns the shell.
  const meetingDraft = useMemo<MeetingDraft>(() => ({}), [sessionKind, sessionScopeKey])
  const agendaCache = useMemo<AgendaCache>(() => ({}), [sessionKind, sessionScopeKey])
  const sourcesCache = useMemo<SourcesCache>(() => ({}), [sessionKind, sessionScopeKey])
  const teamCache = useMemo<TeamCache>(() => ({}), [sessionKind, sessionScopeKey])
  const remoteWarmCache = useMemo(() => createRemoteWarmCache(), [sessionKind, sessionScopeKey])
  useEffect(() => () => remoteWarmCache.dispose(), [remoteWarmCache])

  const caches = useMemo<ShellCaches>(
    () => ({ meetingDraft, agendaCache, sourcesCache, teamCache, remoteWarmCache }),
    [meetingDraft, agendaCache, sourcesCache, teamCache, remoteWarmCache],
  )
  const guestEmail = useMemo(() => ({ current: '' }), [sessionKind])
  const actorRef = useRef(actor)
  actorRef.current = actor

  const services = useMemo(
    () => (sandbox ? createSandboxServices() : createApiServices(() => actorRef.current, apiBaseUrl)),
    [apiBaseUrl],
  )

  const toastTimerRef = useRef<number | undefined>(undefined)
  const showToast = useCallback((text: string) => {
    dispatch(setToast(text))
    if (toastTimerRef.current !== undefined) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      dispatch(setToast(''))
      toastTimerRef.current = undefined
    }, 2800)
  }, [dispatch])
  useEffect(() => () => { if (toastTimerRef.current !== undefined) window.clearTimeout(toastTimerRef.current) }, [])

  const rolesGenerationRef = useRef(0)
  const refreshRoles = useCallback(() => {
    const gen = ++rolesGenerationRef.current
    void services.listMeetings().then((meetings) => {
      if (gen !== rolesGenerationRef.current) return
      const names = new Set<string>(DEFAULT_ROLES)
      for (const m of meetings) for (const p of m.participants) if (p.trim()) names.add(p.trim())
      dispatch(setRoles(Array.from(names)))
    }).catch(() => {
      /* best-effort legacy role hydration; defaults remain active */
    })
  }, [dispatch, services])

  useEffect(() => {
    rolesGenerationRef.current++
    if (session !== 'legacy') return
    refreshRoles()
    const unsubscribe = services.subscribe('run', refreshRoles)
    return () => {
      rolesGenerationRef.current++
      unsubscribe()
    }
  }, [refreshRoles, services, session, sessionScopeKey])

  const applyActor = useCallback((next: string) => {
    dispatch(setActor(next))
    try { sessionStorage.setItem(ROLE_KEY, next) } catch { /* ignore storage restrictions */ }
  }, [dispatch])

  return { sessionKind, sessionScopeKey, caches, guestEmail, services, showToast, applyActor }
}

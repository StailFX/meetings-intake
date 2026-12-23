import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useConfirmAction } from '../../../ConfirmAction'
import type { SessionControl } from '../../../GuestAccess'
import { brojsHost, getEffectiveApiBaseUrl, sandbox, useHashRouting } from '../../../releaseRuntime'
import { selectActor, selectFlags, selectRoles, selectToast, useWorkspaceSelector } from '../../../store'
import { NAV_ITEMS, filterVisibleNavItems, resolveShellRouteContext } from '../model/navConfig'
import { buildRemoteSlotConfig, resolveShellModuleUrls } from '../model/remoteConfig'
import type { ParsedRoute } from '../model/types'
import { useNavMarker } from './useNavMarker'
import { useShellBilling } from './useShellBilling'
import { useShellNavigation } from './useShellNavigation'
import { useShellRuntime } from './useShellRuntime'
import { useShellSession } from './useShellSession'
import { useStageTransition } from './useStageTransition'

export function useShellController(sessionControl: SessionControl) {
  const legacyActor = useWorkspaceSelector(selectActor)
  const roles = useWorkspaceSelector(selectRoles)
  const actorOptions = roles.map((value) => ({ value, label: value }))
  const toast = useWorkspaceSelector(selectToast)
  const flags = useWorkspaceSelector(selectFlags)

  const apiBaseUrl = getEffectiveApiBaseUrl()
  const { session, account, setSession, retry } = sessionControl
  const actor = account?.user.name ?? legacyActor
  const writable = !account || account.role === 'owner' || account.role === 'lead'
  const canViewTeam = Boolean(account && account.role !== 'viewer')

  const { sessionKind, sessionScopeKey, caches, guestEmail, services, showToast, applyActor } = useShellRuntime({
    session, account, actor, apiBaseUrl,
  })

  const hashMode = useHashRouting()
  const logoutPending = useRef(false)
  const audioActive = useRef(false)
  const { request, dialog, close } = useConfirmAction()
  const { locationPath, setLocationPath, navigate } = useShellNavigation({ hashMode, audioActive, logoutPending, request })
  useLayoutEffect(() => close, [sessionKind, sessionScopeKey, locationPath, close])

  const changeActor = (next: string) => {
    if (next === actor) return
    if (!audioActive.current) return applyActor(next)
    request({
      title: 'Сменить участника?', description: 'При смене участника несохранённая аудиозапись и правки будут потеряны.',
      label: 'Сменить участника', onConfirm: () => applyActor(next),
    })
  }

  const routeCtx = resolveShellRouteContext(locationPath, Boolean(account), canViewTeam)
  const sessionActions = useShellSession({
    account, apiBaseUrl, section: routeCtx.parsed.section, remoteWarmCache: caches.remoteWarmCache,
    teamCache: caches.teamCache, audioActive, logoutPending, setSession, navigate, showToast, request,
  })

  const billing = useShellBilling({ account, apiBaseUrl, monetizationEnabled: flags.monetization, services, setSession })
  const moduleUrls = useMemo(() => resolveShellModuleUrls(brojsHost || sandbox), [brojsHost, sandbox])
  const forwardedFlags = useMemo(() => ({ ...flags, auth: Boolean(account) }), [flags, account])
  const hostAuth = useMemo(
    () => (account ? { auth: { user: account.user, team: { id: account.team.id }, role: account.role, permissions: account.permissions }, onUnauthorized: sessionActions.onUnauthorized } : {}),
    [account, sessionActions.onUnauthorized],
  )
  const buildRemoteConfig = useCallback(
    (target: ParsedRoute, search = '') => buildRemoteSlotConfig({
      target, search, hashMode, account, hostAuth, moduleUrls, apiBaseUrl, actor, billing, forwardedFlags, followupEnabled: flags.followup, navigate, services,
    }),
    [account, actor, apiBaseUrl, billing, flags.followup, forwardedFlags, hashMode, hostAuth, moduleUrls, navigate, services],
  )

  const stage = useStageTransition({
    locationPath, currentSearch: routeCtx.currentUrl.search, parsed: routeCtx.parsed, account, canViewTeam, writable,
    agendaEnabled: flags.agenda, sessionKind, apiBaseUrl, services, caches, buildRemoteConfig,
  })

  const visibleNavItems = useMemo(
    () => filterVisibleNavItems({ canViewTeam, agendaEnabled: flags.agenda, followupEnabled: flags.followup, writable }),
    [flags.agenda, flags.followup, writable, canViewTeam],
  )
  useEffect(() => {
    const current = NAV_ITEMS.find((item) => item.key === routeCtx.parsed.section)
    document.title = sessionKind === 'login' ? 'Реплика' : current ? `${current.label} · Реплика` : 'Реплика'
  }, [routeCtx.parsed.section, sessionKind])

  const navMarker = useNavMarker(routeCtx.parsed.section, sessionKind, visibleNavItems)
  const displayedRemote = buildRemoteConfig(stage.displayedParsed, stage.displayedUrl.search)

  return {
    session, account, setSession, retry, sessionKind, actor, actorOptions, writable, canViewTeam,
    apiBaseUrl, toast, flags, caches, guestEmail, services, audioActive, request, dialog,
    setLocationPath, navigate, changeActor, routeCtx, sessionActions, billing,
    stage, displayedRemote, visibleNavItems, navMarker,
  }
}

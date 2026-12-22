import { Global } from '@emotion/react'
import { ButtonBase } from '@replica/ui'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useConfirmAction } from '../ConfirmAction'
import type { SessionControl } from '../GuestAccess'
import { brojsHost, getEffectiveApiBaseUrl, sandbox, useHashRouting } from '../releaseRuntime'
import { selectActor, selectFlags, selectRoles, selectToast, useWorkspaceSelector } from '../store'
import { AccountDialogs, type AccountDialogKind } from '../Team'
import { NAV_ITEMS, filterVisibleNavItems, resolveShellRouteContext } from './navConfig'
import { buildRemoteSlotConfig, resolveShellModuleUrls } from './remoteConfig'
import { ShellGuestFallback } from './ShellGuestFallback'
import { RightWorkspace, ShellLayout, shellGlobalStyles } from './shellLayout.styles'
import { ShellSidebar } from './ShellSidebar'
import { ShellToast } from './ShellToast'
import { ShellTopbar } from './ShellTopbar'
import { ShellWorkspace } from './ShellWorkspace'
import type { ParsedRoute } from './types'
import { useNavMarker } from './useNavMarker'
import { useShellBilling } from './useShellBilling'
import { useShellNavigation } from './useShellNavigation'
import { useShellRuntime } from './useShellRuntime'
import { useShellSession } from './useShellSession'
import { useStageTransition } from './useStageTransition'

export function ShellContent({ sessionControl }: { sessionControl: SessionControl }) {
  const legacyActor = useWorkspaceSelector(selectActor)
  const roles = useWorkspaceSelector(selectRoles)
  const actorOptions = roles.map((value) => ({ value, label: value }))
  const toast = useWorkspaceSelector(selectToast)
  const flags = useWorkspaceSelector(selectFlags)

  const mainRef = useRef<HTMLElement>(null)
  const apiBaseUrl = getEffectiveApiBaseUrl()
  const { session, account, setSession, retry } = sessionControl
  const actor = account?.user.name ?? legacyActor
  const writable = !account || account.role === 'owner' || account.role === 'lead'
  const canViewTeam = Boolean(account && account.role !== 'viewer')

  const { sessionKind, sessionScopeKey, caches, guestEmail, services, showToast, applyActor } = useShellRuntime({
    session, account, actor, apiBaseUrl,
  })

  // D-05: Single shared AccountDialogs controller for both mobile & desktop triggers.
  const [accountDialog, setAccountDialog] = useState<AccountDialogKind>(null)
  useEffect(() => { setAccountDialog(null) }, [sessionKind, account?.user.id])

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

  const { currentUrl, home, accessRoute, parsed, invite, resetToken } = resolveShellRouteContext(locationPath, Boolean(account), canViewTeam)
  const { loggingOut, switchingTeam, onUnauthorized, applyAccountUpdate, handleSwitchTeam, logout } = useShellSession({
    account, apiBaseUrl, section: parsed.section, remoteWarmCache: caches.remoteWarmCache,
    teamCache: caches.teamCache, audioActive, logoutPending, setSession, navigate, showToast, request,
  })
  const setShell = useCallback((node: HTMLDivElement | null) => { if (node) node.inert = loggingOut }, [loggingOut])

  const billing = useShellBilling({ account, apiBaseUrl, monetizationEnabled: flags.monetization, services, setSession })
  const moduleUrls = useMemo(() => resolveShellModuleUrls(brojsHost || sandbox), [brojsHost, sandbox])
  const forwardedFlags = useMemo(() => ({ ...flags, auth: Boolean(account) }), [flags, account])
  const hostAuth = useMemo(
    () => (account ? { auth: { user: account.user, team: { id: account.team.id }, role: account.role, permissions: account.permissions }, onUnauthorized } : {}),
    [account, onUnauthorized],
  )
  const buildRemoteConfig = useCallback(
    (target: ParsedRoute, search = '') => buildRemoteSlotConfig({
      target, search, hashMode, account, hostAuth, moduleUrls, apiBaseUrl, actor, billing, forwardedFlags, followupEnabled: flags.followup, navigate, services,
    }),
    [account, actor, apiBaseUrl, billing, flags.followup, forwardedFlags, hashMode, hostAuth, moduleUrls, navigate, services],
  )

  const { displayedUrl, displayedParsed, displayedViewKey, stageLeaving, subviewTransition } = useStageTransition({
    locationPath, currentSearch: currentUrl.search, parsed, account, canViewTeam, writable,
    agendaEnabled: flags.agenda, sessionKind, apiBaseUrl, services, caches, buildRemoteConfig,
  })

  const visibleNavItems = useMemo(
    () => filterVisibleNavItems({ canViewTeam, agendaEnabled: flags.agenda, followupEnabled: flags.followup, writable }),
    [flags.agenda, flags.followup, writable, canViewTeam],
  )
  useEffect(() => {
    const current = NAV_ITEMS.find((item) => item.key === parsed.section)
    document.title = sessionKind === 'login' ? 'Реплика' : current ? `${current.label} · Реплика` : 'Реплика'
  }, [parsed.section, sessionKind])

  const { activeNavRef, markerRef } = useNavMarker(parsed.section, sessionKind, visibleNavItems)
  const openCreateTeam = useCallback(() => setAccountDialog('create-team'), [])
  const openProfile = useCallback(() => setAccountDialog('profile'), [])
  const closeAccountDialog = useCallback(() => setAccountDialog(null), [])

  const onNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault(); navigate(href)
  }

  if (session !== 'legacy' && (!account || invite || resetToken)) {
    return (
      <ShellGuestFallback
        session={session} landingEnabled={flags.landing} home={home} accessRoute={accessRoute}
        currentPathname={currentUrl.pathname} invite={invite} resetToken={resetToken}
        guestEmail={guestEmail} retry={retry} navigate={navigate} onSuccessPath={setLocationPath} setSession={setSession}
      />
    )
  }

  const displayedRemote = buildRemoteConfig(displayedParsed, displayedUrl.search)
  const sharedMenuProps = {
    account, apiBaseUrl, actor, actorOptions, changeActor, logout, onSwitchTeam: handleSwitchTeam,
    onAccountUpdated: applyAccountUpdate, onOpenCreateTeam: openCreateTeam,
    onOpenProfile: openProfile, switchingTeam, activeSection: parsed.section, writable,
  }
  return (
    <>
      <ShellLayout className="rs-shell" ref={setShell} aria-hidden={loggingOut || undefined}>
        {dialog}
        <Global styles={shellGlobalStyles} />
        <ButtonBase className="rs-skip" onClick={() => { mainRef.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) }}>
          К содержимому
        </ButtonBase>
        <ShellSidebar {...sharedMenuProps} visibleNavItems={visibleNavItems} activeNavRef={activeNavRef} markerRef={markerRef} onNavClick={onNavClick} monetizationEnabled={flags.monetization} billing={billing} canViewTeam={canViewTeam} />
        <RightWorkspace className="rs-right">
          <ShellTopbar {...sharedMenuProps} />
          <ShellWorkspace
            mainRef={mainRef} displayedUrl={displayedUrl} displayedParsed={displayedParsed} displayedViewKey={displayedViewKey}
            displayedRemote={displayedRemote} stageLeaving={stageLeaving} subviewTransition={subviewTransition}
            account={account} actor={actor} apiBaseUrl={apiBaseUrl} canViewTeam={canViewTeam} writable={writable}
            flags={flags} services={services} caches={caches} audioActive={audioActive} request={request}
            navigate={navigate} applyAccountUpdate={applyAccountUpdate}
          />
        </RightWorkspace>
        {account && (
          <AccountDialogs account={account} apiBaseUrl={apiBaseUrl} activeDialog={accountDialog} onClose={closeAccountDialog} onAccountUpdated={applyAccountUpdate} />
        )}
      </ShellLayout>
      <ShellToast toast={toast} loggingOut={loggingOut} />
    </>
  )
}

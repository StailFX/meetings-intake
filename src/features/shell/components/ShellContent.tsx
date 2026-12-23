import { Global } from '@emotion/react'
import { ButtonBase } from '@replica/ui'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { SessionControl } from '../../../GuestAccess'
import { AccountDialogs, type AccountDialogKind } from '../../../Team'
import { useShellController } from '../hooks/useShellController'
import { shellGlobalStyles } from '../styles/global'
import { RightWorkspace, ShellLayout } from '../styles/layout'
import { ShellGuestFallback } from './ShellGuestFallback'
import { ShellSidebar } from './ShellSidebar'
import { ShellToast } from './ShellToast'
import { ShellTopbar } from './ShellTopbar'
import { ShellWorkspace } from './ShellWorkspace'

export function ShellContent({ sessionControl }: { sessionControl: SessionControl }) {
  const mainRef = useRef<HTMLElement>(null)
  const ctrl = useShellController(sessionControl)
  const { currentUrl, home, accessRoute, parsed, invite, resetToken } = ctrl.routeCtx
  const { loggingOut, switchingTeam, applyAccountUpdate, handleSwitchTeam, logout } = ctrl.sessionActions

  // D-05: Single shared AccountDialogs controller for both mobile & desktop triggers.
  const [accountDialog, setAccountDialog] = useState<AccountDialogKind>(null)
  useEffect(() => { setAccountDialog(null) }, [ctrl.sessionKind, ctrl.account?.user.id])

  const setShell = useCallback((node: HTMLDivElement | null) => { if (node) node.inert = loggingOut }, [loggingOut])
  const openCreateTeam = useCallback(() => setAccountDialog('create-team'), [])
  const openProfile = useCallback(() => setAccountDialog('profile'), [])
  const closeAccountDialog = useCallback(() => setAccountDialog(null), [])

  const onNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault(); ctrl.navigate(href)
  }

  if (ctrl.session !== 'legacy' && (!ctrl.account || invite || resetToken)) {
    return (
      <ShellGuestFallback
        session={ctrl.session} landingEnabled={ctrl.flags.landing} home={home} accessRoute={accessRoute}
        currentPathname={currentUrl.pathname} invite={invite} resetToken={resetToken}
        guestEmail={ctrl.guestEmail} retry={ctrl.retry} navigate={ctrl.navigate}
        onSuccessPath={ctrl.setLocationPath} setSession={ctrl.setSession}
      />
    )
  }

  const sharedMenuProps = {
    account: ctrl.account, apiBaseUrl: ctrl.apiBaseUrl, actor: ctrl.actor, actorOptions: ctrl.actorOptions,
    changeActor: ctrl.changeActor, logout, onSwitchTeam: handleSwitchTeam, onAccountUpdated: applyAccountUpdate,
    onOpenCreateTeam: openCreateTeam, onOpenProfile: openProfile, switchingTeam,
    activeSection: parsed.section, writable: ctrl.writable,
  }

  return (
    <>
      <ShellLayout className="rs-shell" ref={setShell} aria-hidden={loggingOut || undefined}>
        {ctrl.dialog}
        <Global styles={shellGlobalStyles} />
        <ButtonBase className="rs-skip" onClick={() => { mainRef.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) }}>
          К содержимому
        </ButtonBase>
        <ShellSidebar
          {...sharedMenuProps} visibleNavItems={ctrl.visibleNavItems} activeNavRef={ctrl.navMarker.activeNavRef}
          markerRef={ctrl.navMarker.markerRef} onNavClick={onNavClick}
          monetizationEnabled={ctrl.flags.monetization} billing={ctrl.billing} canViewTeam={ctrl.canViewTeam}
        />
        <RightWorkspace className="rs-right">
          <ShellTopbar {...sharedMenuProps} />
          <ShellWorkspace
            mainRef={mainRef} displayedUrl={ctrl.stage.displayedUrl} displayedParsed={ctrl.stage.displayedParsed}
            displayedViewKey={ctrl.stage.displayedViewKey} displayedRemote={ctrl.displayedRemote}
            stageLeaving={ctrl.stage.stageLeaving} subviewTransition={ctrl.stage.subviewTransition}
            account={ctrl.account} actor={ctrl.actor} apiBaseUrl={ctrl.apiBaseUrl}
            canViewTeam={ctrl.canViewTeam} writable={ctrl.writable} flags={ctrl.flags} services={ctrl.services}
            caches={ctrl.caches} audioActive={ctrl.audioActive} request={ctrl.request}
            navigate={ctrl.navigate} applyAccountUpdate={applyAccountUpdate}
          />
        </RightWorkspace>
        {ctrl.account && (
          <AccountDialogs
            account={ctrl.account} apiBaseUrl={ctrl.apiBaseUrl} activeDialog={accountDialog}
            onClose={closeAccountDialog} onAccountUpdated={applyAccountUpdate}
          />
        )}
      </ShellLayout>
      <ShellToast toast={ctrl.toast} loggingOut={loggingOut} />
    </>
  )
}

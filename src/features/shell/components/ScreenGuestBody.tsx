import type { Identity } from '../../../apiClient'
import { Access, type LoadingTone, type Session } from '../../../GuestAccess'
import { Landing } from '../../../Landing'
import { routeHref } from '../../../releaseRuntime'
import type { ParsedGuestRoute } from '../model/guestRoute'
import { GuestViewport } from '../styles/guestViewport'

export function ScreenGuestBody({
  session,
  displayed,
  computedTone,
  guestLeaving,
  guestEmail,
  landingEnabled,
  retry,
  navigate,
  setLocationPath,
  setSession,
}: {
  session: Session
  displayed: ParsedGuestRoute
  computedTone: LoadingTone
  guestLeaving: boolean
  guestEmail: { current: string }
  landingEnabled: boolean
  retry: () => void
  navigate: (path: string) => void
  setLocationPath: (path: string) => void
  setSession: (next: Identity) => void
}) {
  if (session === 'login' && displayed.displayedHome) {
    return (
      <GuestViewport $leaving={guestLeaving}>
        <div key="landing" className="rs-guest-view" data-leaving={guestLeaving ? '' : undefined}>
          <Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
        </div>
      </GuestViewport>
    )
  }

  return (
    <GuestViewport $leaving={guestLeaving}>
      <div key="access" className="rs-guest-view" data-leaving={guestLeaving ? '' : undefined}>
        <Access
          key={displayed.invite ?? displayed.resetToken ?? 'access'}
          session={session}
          loadingTone={computedTone}
          invite={displayed.invite}
          resetToken={displayed.resetToken}
          retry={retry}
          guestEmail={displayed.displayedAccessRoute ? guestEmail : undefined}
          initialRegister={displayed.pathname === '/register'}
          navigateGuest={displayed.displayedAccessRoute && landingEnabled ? navigate : undefined}
          onSuccess={next => {
            if (displayed.invite || displayed.resetToken || displayed.displayedAccessRoute) {
              window.history.replaceState(window.history.state, '', routeHref('/meetings'))
              setLocationPath('/meetings')
            }
            setSession(next)
          }}
        />
      </div>
    </GuestViewport>
  )
}

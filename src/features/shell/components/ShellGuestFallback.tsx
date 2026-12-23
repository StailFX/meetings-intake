import { Global, css } from '@emotion/react'
import type { Identity } from '../../../apiClient'
import type { Session } from '../../../GuestAccess'
import { Landing } from '../../../Landing'
import { routeHref } from '../../../releaseRuntime'
import { Access } from '../../../Team'

const guestBodyReset = css`body { margin: 0; }`

export function ShellGuestFallback({
  session,
  landingEnabled,
  home,
  accessRoute,
  currentPathname,
  invite,
  resetToken,
  guestEmail,
  retry,
  navigate,
  onSuccessPath,
  setSession,
}: {
  session: Session
  landingEnabled: boolean
  home: boolean
  accessRoute: boolean
  currentPathname: string
  invite?: string
  resetToken?: string
  guestEmail: { current: string }
  retry: () => void
  navigate: (path: string) => void
  onSuccessPath: (path: string) => void
  setSession: (next: Identity) => void
}) {
  const effectiveAccessRoute = (!landingEnabled && home) || accessRoute
  if (session === 'login' && landingEnabled && home) {
    return (
      <>
        <Global styles={guestBodyReset} />
        <Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
      </>
    )
  }
  return (
    <>
      <Global styles={guestBodyReset} />
      <Access
        key={invite ?? resetToken ?? 'access'}
        session={session}
        invite={invite}
        resetToken={resetToken}
        retry={retry}
        guestEmail={effectiveAccessRoute ? guestEmail : undefined}
        initialRegister={currentPathname === '/register'}
        navigateGuest={effectiveAccessRoute && landingEnabled ? navigate : undefined}
        onSuccess={next => {
          if (invite || resetToken || effectiveAccessRoute) {
            window.history.replaceState(window.history.state, '', routeHref('/meetings'))
            onSuccessPath('/meetings')
          }
          setSession(next)
        }}
      />
    </>
  )
}

import { Global } from '@emotion/react'
import { ReplicaGlobalStyles } from '@replica/ui'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readSessionToken } from './apiClient'
import { Access, SessionProgress, type LoadingTone, useSession } from './GuestAccess'
import { Landing } from './Landing'
import { getEffectiveApiBaseUrl, getEffectiveFeatureFlags, routeHref } from './releaseRuntime'
import { GuestViewport, guestBodyStyle } from './screen/guestRouter'
import { useGuestRouteTransition } from './screen/useGuestRouteTransition'
import { useScreenCurtain } from './screen/useScreenCurtain'
import { WorkspaceLoader, loadWorkspace } from './screen/WorkspaceLoader'
import { ShellErrorBoundary } from './ShellErrorBoundary'
import { IntakeEmotionProvider } from './theme'

function ScreenContent() {
  const flags = useMemo(() => getEffectiveFeatureFlags(), [])
  const sessionControl = useSession(flags.auth, getEffectiveApiBaseUrl())
  const { session, account, setSession, retry } = sessionControl

  const {
    livePath,
    current,
    displayed,
    needsWorkspace,
    guestLeaving,
    setLocationPath,
    navigate,
  } = useGuestRouteTransition({ session, accountPresent: Boolean(account), landingEnabled: flags.landing })

  const [shellReady, setShellReady] = useState(false)
  const markShellReady = useCallback(() => setShellReady(true), [])
  const markShellLoading = useCallback(() => setShellReady(false), [])
  useEffect(() => { if (!needsWorkspace) setShellReady(false) }, [needsWorkspace])

  const isLoading = session === 'loading' || (needsWorkspace && !shellReady)
  const computedTone: LoadingTone = needsWorkspace
    ? 'light'
    : (current.home || current.accessRoute || Boolean(current.invite) || Boolean(current.resetToken)) && !readSessionToken()
      ? 'dark'
      : 'light'
  const curtain = useScreenCurtain({ isLoading, computedTone, needsWorkspace })
  const guestEmail = useMemo(() => ({ current: '' }), [session])

  useEffect(() => {
    if (!current.invite && readSessionToken()) void loadWorkspace().catch(() => {})
  }, [current.invite])

  useEffect(() => {
    if (!needsWorkspace && session === 'login') document.title = 'Реплика'
  }, [needsWorkspace, session])

  let content: ReactNode
  if (needsWorkspace) {
    content = (
      <ShellErrorBoundary resetKey={livePath} title="Рабочее пространство" onError={markShellReady} onRetry={markShellLoading}>
        <WorkspaceLoader
          sessionControl={sessionControl}
          onReady={markShellReady}
          fallback={curtain.phase === 'visible' ? null : (
            <SessionProgress
              tone="light"
              caption="Загружаем рабочее пространство…"
              role="status"
              aria-busy="true"
              aria-label="Загружаем рабочее пространство"
            />
          )}
        />
      </ShellErrorBoundary>
    )
  } else if (session === 'loading') {
    content = null
  } else if (session === 'login' && displayed.displayedHome) {
    content = (
      <GuestViewport $leaving={guestLeaving}>
        <div key="landing" className="rs-guest-view" data-leaving={guestLeaving ? '' : undefined}>
          <Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
        </div>
      </GuestViewport>
    )
  } else {
    content = (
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
            navigateGuest={displayed.displayedAccessRoute && flags.landing ? navigate : undefined}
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

  return (
    <>
      <ReplicaGlobalStyles stableScrollbar={needsWorkspace} />
      <Global styles={guestBodyStyle} />
      {content}
      {curtain.phase !== 'hidden' && (
        <SessionProgress
          overlay
          leaving={curtain.phase === 'leaving'}
          tone={curtain.tone}
          caption={curtain.caption}
          role={curtain.phase === 'visible' ? 'status' : undefined}
          aria-busy={curtain.phase === 'visible' ? 'true' : undefined}
          aria-hidden={curtain.phase === 'leaving' ? true : undefined}
          aria-label={curtain.phase === 'visible' ? (needsWorkspace ? 'Загружаем рабочее пространство' : 'Проверяем вход') : undefined}
        />
      )}
    </>
  )
}

export default function Screen() {
  return (
    <IntakeEmotionProvider>
      <ScreenContent />
    </IntakeEmotionProvider>
  )
}

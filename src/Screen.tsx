import { Global, css, keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { ReplicaGlobalStyles } from '@replica/ui'
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { readSessionToken } from './apiClient'
import { Access, SessionProgress, type LoadingTone, useSession, type SessionControl } from './GuestAccess'
import { Landing } from './Landing'
import { getEffectiveApiBaseUrl, getEffectiveFeatureFlags, routeHref, useHashRouting } from './releaseRuntime'
import { ShellErrorBoundary } from './ShellErrorBoundary'
import { pushShellRoute, shellIndex, shellRoute } from './shellRouting'
import { evictFailedSystemChunk } from './systemRetry'
import { IntakeEmotionProvider } from './theme'

const guestBodyStyle = css`body { margin: 0; }`

const guestEnter = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

const GuestViewport = styled.div<{ $leaving?: boolean }>`
  min-height: 100vh;
  min-height: 100svh;
  background: #082b25;

  > .rs-guest-view {
    opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
    pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
    transition: opacity 150ms cubic-bezier(0.4, 0, 0.2, 1);

    @media (prefers-reduced-motion: no-preference) {
      &:not([data-leaving]) {
        animation: ${guestEnter} 320ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
      }
    }

    &[data-leaving] {
      animation: none;
      opacity: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      opacity: 1;
      transition: none;
      animation: none;
    }
  }
`

let workspacePromise: Promise<typeof import('./Shell')> | null = null
let workspaceShell: ReturnType<typeof lazy<typeof import('./Shell')['default']>> | null = null

function loadWorkspace() {
  workspacePromise ??= import('./Shell').catch(error => {
    workspacePromise = null
    workspaceShell = null
    evictFailedSystemChunk(error)
    throw error
  })
  return workspacePromise
}

function getWorkspaceShell() {
  workspaceShell ??= lazy(loadWorkspace)
  return workspaceShell
}

function ShellReadyPing({ onReady }: { onReady: () => void }) {
  useLayoutEffect(() => {
    onReady()
  }, [onReady])
  return null
}

function WorkspaceLoader({
  sessionControl,
  onReady,
}: {
  sessionControl: SessionControl
  onReady: () => void
}) {
  const WorkspaceShell = getWorkspaceShell()
  return (
    <Suspense fallback={null}>
      <WorkspaceShell sessionControl={sessionControl} />
      <ShellReadyPing onReady={onReady} />
    </Suspense>
  )
}

function ScreenContent() {
  const flags = useMemo(() => getEffectiveFeatureFlags(), [])
  const apiBaseUrl = getEffectiveApiBaseUrl()
  const sessionControl = useSession(flags.auth, apiBaseUrl)
  const { session, account, setSession, retry } = sessionControl

  const [locationPath, setLocationPath] = useState(shellRoute)
  const [displayedGuestPath, setDisplayedGuestPath] = useState(locationPath)
  const [guestLeaving, setGuestLeaving] = useState(false)
  const wasWorkspace = useRef(false)
  const livePath = wasWorkspace.current ? shellRoute() : locationPath
  const currentUrl = new URL(livePath, location.origin)
  const home = currentUrl.pathname === '/'
  const accessRoute = currentUrl.pathname === '/login' || currentUrl.pathname === '/register'
  const invite = /^\/invite\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const resetToken = /^\/reset-password\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const needsWorkspace = session === 'legacy' || (Boolean(account) && !invite && !resetToken)

  const displayedGuestUrl = new URL(wasWorkspace.current ? livePath : displayedGuestPath, location.origin)
  const displayedHome = flags.landing && displayedGuestUrl.pathname === '/'
  const displayedAccessRoute = (!flags.landing && displayedGuestUrl.pathname === '/') || displayedGuestUrl.pathname === '/login' || displayedGuestUrl.pathname === '/register'
  const displayedInvite = /^\/invite\/([^/]+)\/?$/.exec(displayedGuestUrl.pathname)?.[1]
  const displayedResetToken = /^\/reset-password\/([^/]+)\/?$/.exec(displayedGuestUrl.pathname)?.[1]

  useEffect(() => {
    if (needsWorkspace) {
      setGuestLeaving(false)
      setDisplayedGuestPath(locationPath)
      return
    }
    if (locationPath === displayedGuestPath) {
      setGuestLeaving(false)
      return
    }
    const reduced = typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nextUrl = new URL(locationPath, location.origin)
    const prevUrl = new URL(displayedGuestPath, location.origin)
    const nextSurface = flags.landing && session === 'login' && nextUrl.pathname === '/' ? 'landing' : 'access'
    const prevSurface = flags.landing && session === 'login' && prevUrl.pathname === '/' ? 'landing' : 'access'
    // Keep Access mounted and let it morph in-place between /login and /register.
    if (reduced || nextSurface === prevSurface || session !== 'login') {
      setGuestLeaving(false)
      setDisplayedGuestPath(locationPath)
      return
    }
    setGuestLeaving(true)
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' })
      setDisplayedGuestPath(locationPath)
      setGuestLeaving(false)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [locationPath, displayedGuestPath, needsWorkspace, session, flags.landing])
  const [shellReady, setShellReady] = useState(false)
  const markShellReady = useCallback(() => setShellReady(true), [])

  useEffect(() => {
    if (!needsWorkspace) setShellReady(false)
  }, [needsWorkspace])

  const isLoading = session === 'loading' || (needsWorkspace && !shellReady)
  const computedTone: LoadingTone = needsWorkspace
    ? 'light'
    : (home || accessRoute || Boolean(invite) || Boolean(resetToken)) && !readSessionToken()
      ? 'dark'
      : 'light'
  const [curtain, setCurtain] = useState<{ phase: 'visible' | 'leaving' | 'hidden'; tone: LoadingTone; caption?: string }>(() => ({
    phase: isLoading ? 'visible' : 'hidden',
    tone: computedTone,
    caption: needsWorkspace ? 'Загружаем рабочее пространство…' : undefined,
  }))

  useEffect(() => {
    if (isLoading) {
      setCurtain({
        phase: 'visible',
        tone: computedTone,
        caption: needsWorkspace ? 'Загружаем рабочее пространство…' : undefined,
      })
      return
    }
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurtain(prev => (prev.phase === 'hidden' ? prev : { ...prev, phase: 'hidden' }))
      return
    }
    const raf = window.requestAnimationFrame(() => {
      setCurtain(prev => (prev.phase === 'visible' ? { ...prev, phase: 'leaving' } : prev))
    })
    return () => window.cancelAnimationFrame(raf)
  }, [isLoading, computedTone, needsWorkspace])

  useEffect(() => {
    if (curtain.phase !== 'leaving') return
    const timer = window.setTimeout(() => {
      setCurtain(prev => (prev.phase === 'leaving' ? { ...prev, phase: 'hidden' } : prev))
    }, 540)
    return () => window.clearTimeout(timer)
  }, [curtain.phase])

  const hashMode = useHashRouting()
  const guestEmail = useMemo(() => ({ current: '' }), [session])

  useEffect(() => {
    if (wasWorkspace.current && !needsWorkspace) {
      const next = shellRoute()
      setLocationPath(next)
      setDisplayedGuestPath(next)
    }
    wasWorkspace.current = needsWorkspace
  }, [needsWorkspace])

  useEffect(() => {
    if (!invite && readSessionToken()) {
      void loadWorkspace().catch(() => {})
    }
  }, [invite])

  useEffect(() => {
    if (needsWorkspace) return
    if (shellIndex() === undefined) {
      window.history.replaceState({ ...window.history.state, replicaShellIndex: 0 }, '')
    }
    const onPopState = () => setLocationPath(shellRoute())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [needsWorkspace])

  useEffect(() => {
    if (!needsWorkspace && session === 'login') {
      document.title = 'Реплика'
    }
  }, [needsWorkspace, session])

  const navigate = useCallback((nextPath: string) => {
    const url = new URL(nextPath, window.location.origin)
    const path = url.pathname + url.search
    if (path !== shellRoute() || hashMode) {
      pushShellRoute(path)
    }
    setLocationPath(path)
    const nextIsAccess = url.pathname === '/login' || url.pathname === '/register'
    const currIsAccess = new URL(locationPath, window.location.origin).pathname === '/login' || new URL(locationPath, window.location.origin).pathname === '/register'
    if (nextIsAccess && currIsAccess) return
    const reduced = typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [hashMode, locationPath])

  const curtainOverlay = curtain.phase !== 'hidden' ? (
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
  ) : null

  if (needsWorkspace) {
    return (
      <>
        <ReplicaGlobalStyles />
        <Global styles={guestBodyStyle} />
        <ShellErrorBoundary resetKey={livePath} title="Рабочее пространство" onError={markShellReady}>
          <WorkspaceLoader sessionControl={sessionControl} onReady={markShellReady} />
        </ShellErrorBoundary>
        {curtainOverlay}
      </>
    )
  }

  const guestStyles = <Global styles={guestBodyStyle} />
  if (session === 'loading') {
    return (
      <>
        {guestStyles}
        {curtainOverlay}
      </>
    )
  }
  if (session === 'login' && displayedHome) {
    return (
      <>
        {guestStyles}
        <GuestViewport $leaving={guestLeaving}>
          <div key="landing" className="rs-guest-view" data-leaving={guestLeaving ? '' : undefined}>
            <Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
          </div>
        </GuestViewport>
        {curtainOverlay}
      </>
    )
  }
  return (
    <>
      {guestStyles}
      <GuestViewport $leaving={guestLeaving}>
        <div key="access" className="rs-guest-view" data-leaving={guestLeaving ? '' : undefined}>
          <Access
            key={displayedInvite ?? displayedResetToken ?? 'access'}
            session={session}
            loadingTone={computedTone}
            invite={displayedInvite}
            resetToken={displayedResetToken}
            retry={retry}
            guestEmail={displayedAccessRoute ? guestEmail : undefined}
            initialRegister={displayedGuestUrl.pathname === '/register'}
            navigateGuest={displayedAccessRoute && flags.landing ? navigate : undefined}
            onSuccess={next => {
              if (displayedInvite || displayedResetToken || displayedAccessRoute) {
                window.history.replaceState(window.history.state, '', routeHref('/meetings'))
                setLocationPath('/meetings')
              }
              setSession(next)
            }}
          />
        </div>
      </GuestViewport>
      {curtainOverlay}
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

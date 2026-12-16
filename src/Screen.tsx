import { Global, css } from '@emotion/react'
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
  const wasWorkspace = useRef(false)
  const livePath = wasWorkspace.current ? shellRoute() : locationPath
  const currentUrl = new URL(livePath, location.origin)
  const home = currentUrl.pathname === '/'
  const accessRoute = currentUrl.pathname === '/login' || currentUrl.pathname === '/register'
  const invite = /^\/invite\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const needsWorkspace = session === 'legacy' || (Boolean(account) && !invite)
  const [shellReady, setShellReady] = useState(false)
  const markShellReady = useCallback(() => setShellReady(true), [])

  useEffect(() => {
    if (!needsWorkspace) setShellReady(false)
  }, [needsWorkspace])

  const isLoading = session === 'loading' || (needsWorkspace && !shellReady)
  const computedTone: LoadingTone = needsWorkspace
    ? 'light'
    : (home || accessRoute || Boolean(invite)) && !readSessionToken()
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
    if (curtain.phase !== 'visible') return
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurtain(prev => ({ ...prev, phase: 'hidden' }))
      return
    }
    let timer: number | undefined
    const raf = window.requestAnimationFrame(() => {
      setCurtain(prev => (prev.phase === 'visible' ? { ...prev, phase: 'leaving' } : prev))
      timer = window.setTimeout(() => {
        setCurtain(prev => (prev.phase === 'leaving' ? { ...prev, phase: 'hidden' } : prev))
      }, 320)
    })
    return () => {
      window.cancelAnimationFrame(raf)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [isLoading, computedTone, needsWorkspace, curtain.phase])

  const hashMode = useHashRouting()
  const guestEmail = useMemo(() => ({ current: '' }), [session])

  useEffect(() => {
    if (wasWorkspace.current && !needsWorkspace) {
      setLocationPath(shellRoute())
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
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [hashMode])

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
  if (session === 'login' && home) {
    return (
      <>
        {guestStyles}
        <Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} />
        {curtainOverlay}
      </>
    )
  }
  return (
    <>
      {guestStyles}
      <Access
        key={invite ?? currentUrl.pathname}
        session={session}
        loadingTone={computedTone}
        invite={invite}
        retry={retry}
        guestEmail={accessRoute ? guestEmail : undefined}
        initialRegister={currentUrl.pathname === '/register'}
        navigateGuest={accessRoute ? navigate : undefined}
        onSuccess={next => {
          if (invite || accessRoute) {
            window.history.replaceState(window.history.state, '', routeHref('/meetings'))
            setLocationPath('/meetings')
          }
          setSession(next)
        }}
      />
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

import { Global, css } from '@emotion/react'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { readSessionToken } from './apiClient'
import { Access, SessionProgress, useSession, type SessionControl } from './GuestAccess'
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

function WorkspaceLoader({ sessionControl }: { sessionControl: SessionControl }) {
  const WorkspaceShell = getWorkspaceShell()
  return (
    <Suspense
      fallback={
        <SessionProgress
          tone="light"
          caption="Загружаем рабочее пространство…"
          role="status"
          aria-busy="true"
          aria-label="Загружаем рабочее пространство"
        />
      }
    >
      <WorkspaceShell sessionControl={sessionControl} />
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

  if (needsWorkspace) {
    return (
      <>
        <Global styles={guestBodyStyle} />
        <ShellErrorBoundary resetKey={livePath} title="Рабочее пространство">
          <WorkspaceLoader sessionControl={sessionControl} />
        </ShellErrorBoundary>
      </>
    )
  }

  const guestStyles = <Global styles={guestBodyStyle} />
  if (session === 'login' && home) {
    return <>{guestStyles}<Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} /></>
  }
  const loadingTone = (home || accessRoute || Boolean(invite)) && !readSessionToken() ? 'dark' : 'light'
  return (
    <>
      {guestStyles}
      <Access
        key={invite ?? currentUrl.pathname}
        session={session}
        loadingTone={loadingTone}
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

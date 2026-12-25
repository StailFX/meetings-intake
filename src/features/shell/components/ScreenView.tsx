import { Global } from '@emotion/react'
import { ReplicaGlobalStyles } from '@replica/ui'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readSessionToken } from '../../../apiClient'
import { SessionProgress, type LoadingTone, useSession } from '../../../GuestAccess'
import { getEffectiveApiBaseUrl, getEffectiveFeatureFlags } from '../../../releaseRuntime'
import { ShellErrorBoundary } from '../../../ShellErrorBoundary'
import { useGuestRouteTransition } from '../hooks/useGuestRouteTransition'
import { useScreenCurtain } from '../hooks/useScreenCurtain'
import { guestBodyStyle } from '../styles/guestViewport'
import { ScreenGuestBody } from './ScreenGuestBody'
import { WorkspaceLoader, loadWorkspace } from './WorkspaceLoader'

export function ScreenView() {
  const flags = useMemo(() => getEffectiveFeatureFlags(), [])
  const sessionControl = useSession(flags.auth, getEffectiveApiBaseUrl())
  const { session, account, setSession, retry } = sessionControl

  const { livePath, current, displayed, needsWorkspace, guestLeaving, setLocationPath, navigate } =
    useGuestRouteTransition({ session, accountPresent: Boolean(account), landingEnabled: flags.landing })

  const [shellReady, setShellReady] = useState(false)
  const markShellReady = useCallback(() => setShellReady(true), [])
  const markShellLoading = useCallback(() => setShellReady(false), [])
  const isShellReady = needsWorkspace && shellReady

  const isLoading = session === 'loading' || (needsWorkspace && !isShellReady)
  const computedTone: LoadingTone = needsWorkspace
    ? 'light'
    : (current.home || current.accessRoute || Boolean(current.invite) || Boolean(current.resetToken)) && !readSessionToken()
      ? 'dark'
      : 'light'
  const curtain = useScreenCurtain({ isLoading, computedTone, needsWorkspace })
  const guestEmail = useMemo(() => ({ current: '' }), [session])

  useEffect(() => {
    if (!current.invite && readSessionToken()) {
      void loadWorkspace().catch(() => { /* best-effort preload; WorkspaceLoader handles errors on mount */ })
    }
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
              tone="light" caption="Загружаем рабочее пространство…"
              role="status" aria-busy="true" aria-label="Загружаем рабочее пространство"
            />
          )}
        />
      </ShellErrorBoundary>
    )
  } else if (session === 'loading') {
    content = null
  } else {
    content = (
      <ScreenGuestBody
        session={session} displayed={displayed} computedTone={computedTone} guestLeaving={guestLeaving}
        guestEmail={guestEmail} landingEnabled={flags.landing} retry={retry}
        navigate={navigate} setLocationPath={setLocationPath} setSession={setSession}
      />
    )
  }

  return (
    <>
      <ReplicaGlobalStyles stableScrollbar={needsWorkspace} />
      <Global styles={guestBodyStyle} />
      {content}
      {curtain.phase !== 'hidden' && (
        <SessionProgress
          overlay leaving={curtain.phase === 'leaving'} tone={curtain.tone} caption={curtain.caption}
          role={curtain.phase === 'visible' ? 'status' : undefined}
          aria-busy={curtain.phase === 'visible' ? 'true' : undefined}
          aria-hidden={curtain.phase === 'leaving' ? true : undefined}
          aria-label={curtain.phase === 'visible' ? (needsWorkspace ? 'Загружаем рабочее пространство' : 'Проверяем вход') : undefined}
        />
      )}
    </>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '../../../GuestAccess'
import { useHashRouting } from '../../../releaseRuntime'
import { mergeHistoryState, pushShellRoute, shellIndex, shellRoute } from '../../../shellRouting'
import { guestSurface, parseGuestRoute, prefersReducedMotion } from '../model/guestRoute'

export function useGuestRouteTransition({
  session,
  accountPresent,
  landingEnabled,
}: {
  session: Session
  accountPresent: boolean
  landingEnabled: boolean
}) {
  const [locationPath, setLocationPath] = useState(shellRoute)
  const [displayedGuestPath, setDisplayedGuestPath] = useState(locationPath)
  const [guestLeaving, setGuestLeaving] = useState(false)
  const wasWorkspace = useRef(false)
  const hashMode = useHashRouting()

  const livePath = wasWorkspace.current ? shellRoute() : locationPath
  const current = parseGuestRoute(livePath, landingEnabled)
  const needsWorkspace = session === 'legacy' || (accountPresent && !current.invite && !current.resetToken)
  const displayed = parseGuestRoute(wasWorkspace.current ? livePath : displayedGuestPath, landingEnabled)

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
    const sameSurface = guestSurface(locationPath, landingEnabled, session) === guestSurface(displayedGuestPath, landingEnabled, session)
    // Keep Access mounted and let it morph in-place between /login and /register.
    if (prefersReducedMotion() || sameSurface || session !== 'login') {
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
  }, [locationPath, displayedGuestPath, needsWorkspace, session, landingEnabled])

  useEffect(() => {
    if (wasWorkspace.current && !needsWorkspace) {
      const next = shellRoute()
      setLocationPath(next)
      setDisplayedGuestPath(next)
    }
    wasWorkspace.current = needsWorkspace
  }, [needsWorkspace])

  useEffect(() => {
    if (needsWorkspace) return
    if (shellIndex() === undefined) {
      window.history.replaceState(mergeHistoryState({ replicaShellIndex: 0 }), '')
    }
    const onPopState = () => setLocationPath(shellRoute())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [needsWorkspace])

  const navigate = useCallback((nextPath: string) => {
    const url = new URL(nextPath, window.location.origin)
    const path = url.pathname + url.search
    if (path !== shellRoute() || (hashMode && !window.location.hash)) pushShellRoute(path)
    setLocationPath(path)
    const nextIsAccess = url.pathname === '/login' || url.pathname === '/register'
    const currIsAccess = parseGuestRoute(locationPath, landingEnabled).accessRoute
    if (nextIsAccess && currIsAccess) return
    if (prefersReducedMotion()) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [landingEnabled, hashMode, locationPath])

  return { livePath, current, displayed, needsWorkspace, guestLeaving, setLocationPath, navigate }
}

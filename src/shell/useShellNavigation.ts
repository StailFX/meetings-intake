import { useCallback, useLayoutEffect, useState, type MutableRefObject } from 'react'
import { routeHref } from '../releaseRuntime'
import { mergeHistoryState, pushShellRoute, shellIndex, shellRoute } from '../shellRouting'
import { sourceRouteWithReturn } from './navConfig'

type ConfirmRequest = (opts: {
  title: string
  description: string
  label: string
  onConfirm: () => void
}) => void

export function useShellNavigation({
  hashMode,
  audioActive,
  logoutPending,
  request,
}: {
  hashMode: boolean
  audioActive: MutableRefObject<boolean>
  logoutPending: MutableRefObject<boolean>
  request: ConfirmRequest
}) {
  const [locationPath, setLocationPath] = useState(shellRoute)

  const needsConfirmation = useCallback(
    (path: string) => audioActive.current && !/^\/meetings\/*(?:\?|$)/.test(path),
    [audioActive],
  )

  const confirmNavigation = useCallback(
    (proceed: () => void) => {
      request({
        title: 'Перейти без сохранения?',
        description: 'Несохранённая аудиозапись и правки будут потеряны.',
        label: 'Перейти без сохранения',
        onConfirm: proceed,
      })
    },
    [request],
  )

  const navigate = useCallback(
    (nextPath: string) => {
      if (logoutPending.current) return
      const url = sourceRouteWithReturn(nextPath)
      const path = url.pathname + url.search
      const proceed = () => {
        if (path !== shellRoute() || (hashMode && !window.location.hash && !audioActive.current)) {
          pushShellRoute(path)
        }
        setLocationPath(path)
      }
      if (needsConfirmation(url.pathname)) confirmNavigation(proceed)
      else proceed()
    },
    [audioActive, confirmNavigation, hashMode, logoutPending, needsConfirmation],
  )

  useLayoutEffect(() => {
    // A traversal can emit both popstate and hashchange. Decide once per destination.
    type Entry = { index: number; key: string }
    const { navigation } = window as Window & {
      navigation?: { currentEntry?: Entry; entries: () => Entry[] }
    }
    if (shellIndex() === undefined) {
      window.history.replaceState(mergeHistoryState({ replicaShellIndex: 0 }), '')
    }
    const currentIndex = () => navigation?.currentEntry?.index ?? shellIndex()
    let originalIndex = currentIndex()
    let handled = locationPath
    let approved: string | undefined

    const onPopState = () => {
      const next = shellRoute()
      const entry = navigation?.currentEntry
      const index = currentIndex()
      if (next === locationPath) originalIndex = index
      if (next === handled) return
      handled = next
      if (next === locationPath) return
      if (!logoutPending.current && (next === approved || !needsConfirmation(next))) {
        setLocationPath(next)
        return
      }

      const delta = originalIndex !== undefined && index !== undefined ? index - originalIndex : 0
      if (delta) window.history.go(-delta)
      else {
        window.history.replaceState(mergeHistoryState({ replicaShellIndex: originalIndex }), '', routeHref(locationPath))
        handled = locationPath
      }
      if (logoutPending.current) return
      confirmNavigation(() => {
        const sameEntry = !navigation || (entry && navigation.entries()[entry.index]?.key === entry.key)
        if (delta && currentIndex() === originalIndex && sameEntry) {
          approved = next
          window.history.go(delta)
        } else {
          pushShellRoute(next)
          setLocationPath(next)
        }
      })
    }

    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [confirmNavigation, locationPath, logoutPending, needsConfirmation])

  return { locationPath, setLocationPath, navigate }
}

import { useCallback, useState, type MutableRefObject } from 'react'
import { pushShellRoute, shellRoute } from '../../../shellRouting'
import { sourceRouteWithReturn } from '../model/navConfig'
import type { ConfirmRequest } from '../model/types'
import { useHistoryGuard } from './useHistoryGuard'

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

  useHistoryGuard({ locationPath, setLocationPath, logoutPending, needsConfirmation, confirmNavigation })

  return { locationPath, setLocationPath, navigate }
}

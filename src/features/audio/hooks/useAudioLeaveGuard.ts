import { useContext, useLayoutEffect, useRef } from 'react'
import { AudioGuard } from '../model/format'

export function useAudioLeaveGuard(active: boolean) {
  const guard = useContext(AudioGuard)
  const release = useRef<() => void>()
  useLayoutEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    if (guard) guard.current = true
    window.addEventListener('beforeunload', warn)
    release.current = () => {
      window.removeEventListener('beforeunload', warn)
      if (guard) guard.current = false
      release.current = undefined
    }
    return release.current
  }, [active, guard])
  return release
}

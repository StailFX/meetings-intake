import { useEffect, useState } from 'react'
import type { LoadingTone } from '../GuestAccess'
import { prefersReducedMotion } from './guestRouter'

export type CurtainState = {
  phase: 'visible' | 'leaving' | 'hidden'
  tone: LoadingTone
  caption?: string
}

export function useScreenCurtain({
  isLoading,
  computedTone,
  needsWorkspace,
}: {
  isLoading: boolean
  computedTone: LoadingTone
  needsWorkspace: boolean
}): CurtainState {
  const [curtain, setCurtain] = useState<CurtainState>(() => ({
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
    if (prefersReducedMotion()) {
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

  return curtain
}

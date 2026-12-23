import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Session } from '../model/session'

export function useCardHeightMorph(register: boolean, session: Session) {
  const heading = useRef<HTMLHeadingElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const settledHeightRef = useRef<number | null>(null)
  const morphingRef = useRef(false)
  const previousForm = useRef(register)

  useEffect(() => {
    const card = cardRef.current
    if (!card || typeof ResizeObserver === 'undefined') return
    const updateHeight = () => { if (!morphingRef.current) settledHeightRef.current = card.offsetHeight }
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(card)
    return () => observer.disconnect()
  }, [session])

  useLayoutEffect(() => {
    if (previousForm.current === register) return
    previousForm.current = register
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('main')?.scrollIntoView({ block: 'start', behavior: 'instant' })

    const card = cardRef.current
    const from = settledHeightRef.current
    const reduced =
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!card || from === null || reduced || window.innerHeight < 460 || typeof card.animate !== 'function') return
    const to = card.offsetHeight
    if (Math.abs(to - from) < 2) return

    morphingRef.current = true
    card.style.overflow = 'hidden'
    const anim = card.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 380, easing: 'cubic-bezier(0.22, 0.61, 0.26, 1)' },
    )
    const cleanup = () => {
      morphingRef.current = false
      card.style.overflow = ''
      settledHeightRef.current = card.offsetHeight
    }
    anim.onfinish = cleanup
    anim.oncancel = cleanup
    return () => { anim.cancel() }
  }, [register])

  const captureCurrentHeight = () => {
    if (cardRef.current && !morphingRef.current) settledHeightRef.current = cardRef.current.offsetHeight
  }

  return { heading, cardRef, captureCurrentHeight }
}

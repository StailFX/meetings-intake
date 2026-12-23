import { useEffect, type MutableRefObject, type RefObject } from 'react'
import { scrollToContent } from './useLandingMotion'

export function useDemoStageObservers(
  stageRef: RefObject<HTMLElement>,
  cancel: () => void,
  interrupt: () => void,
  timersRef: MutableRefObject<number[]>,
) {
  useEffect(() => {
    const visibility = () => { if (document.hidden) interrupt() }
    const node = stageRef.current
    const observer = typeof IntersectionObserver !== 'undefined' && node
      ? new IntersectionObserver((entries) => {
          if (entries[0] && !entries[0].isIntersecting) interrupt()
        })
      : null
    if (observer && node) observer.observe(node)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', cancel)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer?.disconnect()
      motion.removeEventListener('change', cancel)
      document.removeEventListener('visibilitychange', visibility)
      timersRef.current.forEach((id) => window.clearTimeout(id))
    }
  }, [stageRef, cancel, interrupt, timersRef])
}

export function focusTaskCard(stage: HTMLElement | null) {
  const card = stage?.querySelector<HTMLElement>('[data-step]')
  if (!card) return
  card.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
  const { top, bottom, height } = card.getBoundingClientRect()
  if (top >= 0 && bottom <= window.innerHeight) return
  if (height <= window.innerHeight) scrollToContent(card, 'center')
  else scrollToContent(card.querySelector('[role=status]')?.parentElement, 'start')
}

export function focusDemoStage(example: HTMLElement | null) {
  if (!example) return
  example.focus({ preventScroll: true })
  const { top, bottom, height } = example.getBoundingClientRect()
  if (top >= 0 && bottom <= window.innerHeight) return
  scrollToContent(example, height > window.innerHeight ? 'start' : 'center')
}

export function scheduleTextHighlights(
  parts: readonly { kind: string }[],
  hasDate: boolean,
  onHighlight: (kind: string | undefined) => void,
) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return []
  const order = parts.filter((part) => part.kind !== 'plain').map((part) => part.kind)
  if (!hasDate) order.splice(1, 0, 'date')
  return [440, 1500, 2560, 4080].map((time, i) => window.setTimeout(() => onHighlight(order[i]), time))
}

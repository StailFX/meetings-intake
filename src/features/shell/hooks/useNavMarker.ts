import { useLayoutEffect, useRef } from 'react'
import type { NavItem, SectionKey } from '../model/types'

export function useNavMarker(section: SectionKey, sessionKind: string, visibleNavItems: NavItem[]) {
  const activeNavRef = useRef<HTMLAnchorElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const item = activeNavRef.current
    const marker = markerRef.current
    const nav = item?.parentElement
    if (!item || !marker || !nav) {
      marker?.removeAttribute('style')
      return
    }

    // Offsets are relative to the strip even when it is mid-scroll.
    const measure = () => [item.offsetLeft, item.offsetTop, item.offsetWidth, item.offsetHeight, nav.clientWidth]
    let bounds = measure()
    const align = (move: boolean) => {
      const [left, top, width, height, viewport] = bounds
      marker.toggleAttribute('data-moving', move)
      marker.style.width = width + 'px'
      marker.style.height = height + 'px'
      marker.style.transform = `translate(${left}px, ${top}px)`
      if (nav.scrollWidth > viewport) {
        const smooth =
          move &&
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: no-preference)').matches
        nav.scrollTo({ left: left + (width - viewport) / 2, behavior: smooth ? 'smooth' : 'instant' })
      }
    }

    align(!!marker.style.transform)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const next = measure()
      if (next.every((value, i) => value === bounds[i])) return
      bounds = next
      align(false)
    })
    observer.observe(nav)
    nav.querySelectorAll('a').forEach(link => observer.observe(link))
    return () => observer.disconnect()
  }, [section, sessionKind, visibleNavItems])

  return { activeNavRef, markerRef }
}

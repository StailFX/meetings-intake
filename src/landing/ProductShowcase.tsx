import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { View } from './workspaceExample'
import { scrollToContent } from './useLandingMotion'
import type { ShowcaseProps } from './ShowcaseStepsView'
import { ShowcaseTabsPanel } from './ShowcaseTabsPanel'

export type ShowcaseHandle = { openAgenda: () => void; openSummary: () => void }

export const ProductShowcase = forwardRef<ShowcaseHandle, ShowcaseProps>(function ProductShowcase(props, ref) {
  const id = useId()
  const [active, setActive] = useState<View>('digest')
  const [leaving, setLeaving] = useState<View>()
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches)
  const triggers = useRef(new Map<View, HTMLButtonElement>())
  const focusAfterRender = useRef<View | null>(null)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 899px)')
    const update = () => {
      for (const [view, element] of triggers.current) {
        const controlsId = element.getAttribute('aria-controls')
        const panel = controlsId ? document.getElementById(controlsId) : null
        if (element === document.activeElement || panel?.contains(document.activeElement)) {
          focusAfterRender.current = view
          break
        }
      }
      setLeaving(undefined)
      setMobile(media.matches)
      setCollapsed(false)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => setLeaving(undefined)
    reduced.addEventListener('change', finish)
    return () => reduced.removeEventListener('change', finish)
  }, [])

  function select(view: View, close = false) {
    if (active === view && collapsed === close) return
    const animate = !collapsed && !matchMedia('(prefers-reduced-motion: reduce)').matches
    setLeaving(animate ? active : undefined)
    setActive(view)
    setCollapsed(close)
  }

  useLayoutEffect(() => {
    if (!focusAfterRender.current) return
    const trigger = triggers.current.get(focusAfterRender.current)
    trigger?.focus({ preventScroll: true })
    if (trigger && mobile) scrollToView(trigger)
    else scrollToContent(trigger)
    focusAfterRender.current = null
  }, [mobile, active, collapsed])

  function scrollToView(trigger: HTMLButtonElement) {
    // When the preceding accordion closes, aim at the trigger's final position.
    const closing = trigger.closest('[data-showcase]')?.querySelector('[data-leaving]')
    if (closing && (closing.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      trigger.style.scrollMarginTop = (closing.getBoundingClientRect().height + 10) + 'px'
    }
    scrollToContent(trigger, 'start')
    trigger.style.removeProperty('scroll-margin-top')
  }

  function open(view: View) {
    select(view)
    const trigger = triggers.current.get(view)
    trigger?.focus({ preventScroll: true })
    requestAnimationFrame(() => {
      if (document.activeElement !== trigger) return
      if (mobile && trigger) scrollToView(trigger)
      else scrollToContent(trigger?.closest('[data-showcase]'), 'center')
    })
  }

  useImperativeHandle(ref, () => ({
    openAgenda: () => open('agenda'),
    openSummary: () => open('digest'),
  }))

  return (
    <ShowcaseTabsPanel
      {...props}
      id={id}
      active={active}
      leaving={leaving}
      collapsed={collapsed}
      mobile={mobile}
      triggers={triggers}
      focusAfterRender={focusAfterRender}
      select={select}
      open={open}
      clearLeaving={() => setLeaving(undefined)}
    />
  )
})

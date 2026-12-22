import { useEffect, useRef } from 'react'

const reduced = '(prefers-reduced-motion: reduce)'

export function scrollToContent(element: Element | null | undefined, block: ScrollLogicalPosition = 'nearest') {
  element?.scrollIntoView({ block, behavior: matchMedia(reduced).matches ? 'instant' : 'smooth' })
}

// Keep the page readable before hydration, when motion is disabled and without scripting.
export function useLandingMotion() {
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const preference = matchMedia(reduced)
    if (preference.matches || !page.current || !window.IntersectionObserver || !Element.prototype.animate) return

    const running = new Set<Animation>()
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (boundingClientRect.bottom < 0 || target.matches(':focus-within')) continue
        const parent = target.parentElement
        const index = target.matches('.timeline li') && parent ? Array.from(parent.children).indexOf(target) : 0
        const animation = target.animate([
          { opacity: 0.18, transform: 'translateY(22px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 840, delay: index * 115, easing: 'cubic-bezier(.2,.65,.25,1)', fill: 'backwards' })
        running.add(animation)
        animation.onfinish = () => running.delete(animation)
      }
    })
    page.current.querySelectorAll(
      '.feature-title, [data-showcase], .next-meeting .split > div, .timeline li, [data-faq] > div, .closing .section-width',
    ).forEach(element => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element)
    })

    function stop() {
      observer.disconnect()
      running.forEach(animation => animation.cancel())
      running.clear()
    }
    preference.addEventListener('change', stop)
    return () => {
      preference.removeEventListener('change', stop)
      stop()
    }
  }, [])
  return page
}

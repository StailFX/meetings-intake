import { css, keyframes } from '@emotion/react'
import styled from '@emotion/styled'

export function prefersReducedMotion(): boolean {
  return (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export const guestBodyStyle = css`body { margin: 0; }`

const guestEnter = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

export const GuestViewport = styled.div<{ $leaving?: boolean }>`
  min-height: 100vh;
  min-height: 100svh;
  background: #082b25;

  > .rs-guest-view {
    opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
    pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
    transition: opacity 150ms cubic-bezier(0.4, 0, 0.2, 1);

    @media (prefers-reduced-motion: no-preference) {
      &:not([data-leaving]) {
        animation: ${guestEnter} 320ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
      }
    }

    &[data-leaving] { animation: none; opacity: 0; }
    @media (prefers-reduced-motion: reduce) { opacity: 1; transition: none; animation: none; }
  }
`

export function parseGuestRoute(path: string, landingEnabled: boolean) {
  const url = new URL(path, location.origin)
  const pathname = url.pathname
  const home = pathname === '/'
  const accessRoute = pathname === '/login' || pathname === '/register'
  const invite = /^\/invite\/([^/]+)\/?$/.exec(pathname)?.[1]
  const resetToken = /^\/reset-password\/([^/]+)\/?$/.exec(pathname)?.[1]
  return {
    url,
    pathname,
    home,
    accessRoute,
    displayedHome: landingEnabled && home,
    displayedAccessRoute: (!landingEnabled && home) || accessRoute,
    invite,
    resetToken,
  }
}

export function guestSurface(path: string, landingEnabled: boolean, session: unknown): 'landing' | 'access' {
  const pathname = new URL(path, location.origin).pathname
  return landingEnabled && session === 'login' && pathname === '/' ? 'landing' : 'access'
}

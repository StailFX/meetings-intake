export function prefersReducedMotion(): boolean {
  return (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export type ParsedGuestRoute = {
  url: URL
  pathname: string
  home: boolean
  accessRoute: boolean
  displayedHome: boolean
  displayedAccessRoute: boolean
  invite?: string
  resetToken?: string
}

export function parseGuestRoute(path: string, landingEnabled: boolean): ParsedGuestRoute {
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

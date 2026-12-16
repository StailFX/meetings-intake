import { brojsHost, readRoute, routeHref, sandbox } from './releaseRuntime'

export function shellIndex(): number | undefined {
  const index = window.history.state?.replicaShellIndex
  return Number.isSafeInteger(index) ? index : undefined
}

export function pushShellRoute(path: string) {
  const index = shellIndex() ?? 0
  window.history.pushState({ ...window.history.state, replicaShellIndex: index + 1 }, '', routeHref(path))
}

export function shellRoute() {
  // readRoute defaults to /protocols even when Fire has no hash.
  if (brojsHost && !sandbox && !location.hash && /^\/(?:les|meetings-intake)\/?$/i.test(location.pathname)) return '/'
  return readRoute()
}

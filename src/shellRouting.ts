import { brojsHost, readRoute, routeHref, sandbox } from './releaseRuntime'

export function mergeHistoryState(patch: Record<string, unknown>): Record<string, unknown> {
  const state = window.history.state
  return typeof state === 'object' && state !== null && !Array.isArray(state)
    ? { ...(state as Record<string, unknown>), ...patch }
    : { ...patch }
}

export function shellIndex(): number | undefined {
  const state = window.history.state
  const index =
    typeof state === 'object' && state !== null && !Array.isArray(state)
      ? (state as { replicaShellIndex?: unknown }).replicaShellIndex
      : undefined
  return typeof index === 'number' && Number.isSafeInteger(index) ? index : undefined
}

export function pushShellRoute(path: string) {
  const index = shellIndex() ?? 0
  window.history.pushState(mergeHistoryState({ replicaShellIndex: index + 1 }), '', routeHref(path))
}

export function shellRoute() {
  // readRoute defaults to /protocols even when Fire has no hash.
  if (brojsHost && !sandbox && !location.hash && /^\/(?:les|meetings-intake)\/?$/i.test(location.pathname)) return '/'
  return readRoute()
}

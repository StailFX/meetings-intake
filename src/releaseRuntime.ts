export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const RELEASE_VERSION = 'f4-v3'
export const DEFAULT_BOARD_VERSION = 'f4-v2'
export const CDN = 'https://static.brojs.ru'
export let sandbox = false
type BoardVersion = 'f4-v1' | 'f4-v2'
export let boardVersion: BoardVersion = DEFAULT_BOARD_VERSION

function requestedBoardVersion(requested: unknown): BoardVersion | undefined {
  if (requested && typeof requested === 'object' && !Array.isArray(requested)) {
    const feature = requested as Record<string, unknown>
    requested = feature.on === true && feature.key === 'boardVersion' ? feature.value : undefined
  }
  return requested === 'f4-v1' || requested === 'f4-v2' ? requested : undefined
}

export function configureRelease(local: boolean, requested?: unknown) {
  sandbox = local
  boardVersion = requestedBoardVersion(requested) ?? DEFAULT_BOARD_VERSION
}

export function boardModuleUrl(requested: unknown, fallback: BoardVersion) {
  const version = requestedBoardVersion(requested) ?? fallback
  return `${CDN}/meetings-board/${version}/index.js`
}

type RouteLocation = { pathname: string; search: string; hash?: string }
export function readRoute(current: RouteLocation = window.location, local = sandbox) {
  return local ? (current.hash?.startsWith('#/') ? current.hash.slice(1) : '/meetings') : current.pathname + current.search
}
export function routeHref(path: string, current: RouteLocation = window.location, local = sandbox) {
  return local ? `${current.pathname}${current.search}#${path}` : path
}

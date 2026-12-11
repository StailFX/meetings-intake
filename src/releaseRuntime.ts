export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const RELEASE_VERSION = 'f4-v1'
export const CDN = 'https://static.brojs.ru'
export let sandbox = false
export let boardVersion: 'f4-v1' | 'f4-v2' = RELEASE_VERSION

export function configureRelease(local: boolean, requested?: unknown) {
  sandbox = local
  boardVersion = requested === 'f4-v1' || requested === 'f4-v2' ? requested : RELEASE_VERSION
}

export function boardModuleUrl(requested: unknown, fallback: 'f4-v1' | 'f4-v2') {
  const version = requested === 'f4-v1' || requested === 'f4-v2' ? requested : fallback
  return `${CDN}/meetings-board/${version}/index.js`
}

type RouteLocation = { pathname: string; search: string; hash?: string }
export function readRoute(current: RouteLocation = window.location, local = sandbox) {
  return local ? (current.hash?.startsWith('#/') ? current.hash.slice(1) : '/meetings') : current.pathname + current.search
}
export function routeHref(path: string, current: RouteLocation = window.location, local = sandbox) {
  return local ? `${current.pathname}${current.search}#${path}` : path
}

export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const SERVER_API_BASE = `${SERVER_WORKSPACE}/api`
export const RELEASE_VERSION = 'develop'
export const DEFAULT_REMOTE_VERSION = 'develop'
export const DEFAULT_BOARD_VERSION = DEFAULT_REMOTE_VERSION
export const CDN = 'https://static.brojs.ru'

const BROJS_HOSTS = new Set(['ift-1.brojs.ru', 'static.brojs.ru'])
const SAFE_VERSION_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/

export type RemoteApp = 'protocol' | 'board' | 'followup'
export type RemoteVersionKey = 'protocolVersion' | 'boardVersion' | 'followupVersion'

const REMOTE_APP_NAMES: Record<RemoteApp, string> = {
  protocol: 'meetings-protocol',
  board: 'meetings-board',
  followup: 'meetings-followup',
}

const REMOTE_VERSION_KEYS: Record<RemoteApp, RemoteVersionKey> = {
  protocol: 'protocolVersion',
  board: 'boardVersion',
  followup: 'followupVersion',
}

export let sandbox = false
export let brojsHost = false
export let boardVersion: string = DEFAULT_BOARD_VERSION
export let protocolVersion: string = DEFAULT_REMOTE_VERSION
export let followupVersion: string = DEFAULT_REMOTE_VERSION

type HostLocation = {
  origin?: string
  hostname?: string
  pathname?: string
  search?: string
  hash?: string
}

function getWindowLocation(): HostLocation | undefined {
  return typeof window !== 'undefined' ? window.location : undefined
}

export function isBrojsHost(current: HostLocation | undefined = getWindowLocation()): boolean {
  if (!current) return false
  let host = current.hostname || ''
  if (!host && current.origin) {
    try {
      host = new URL(current.origin).hostname
    } catch {
      return false
    }
  }
  return BROJS_HOSTS.has(host.toLowerCase())
}

export function isSandboxRequested(current: HostLocation | undefined = getWindowLocation()): boolean {
  if (!current?.search) return false
  try {
    const value = new URLSearchParams(current.search).get('sandbox')
    return value === '1' || value === 'true'
  } catch {
    return false
  }
}

export function resolveApiBaseUrl(current: HostLocation | undefined = getWindowLocation()): string {
  return isBrojsHost(current) ? SERVER_API_BASE : '/api'
}

export function useHashRouting(local = sandbox, hostedOnBrojs = brojsHost): boolean {
  return local || hostedOnBrojs
}

function isSafeVersion(value: unknown): value is string {
  return typeof value === 'string' && SAFE_VERSION_RE.test(value) && !value.includes('..')
}

function requestedRemoteVersion(requested: unknown, key: RemoteVersionKey): string | undefined {
  if (requested && typeof requested === 'object' && !Array.isArray(requested)) {
    const feature = requested as Record<string, unknown>
    requested = feature.on === true && feature.key === key ? feature.value : undefined
  }
  return isSafeVersion(requested) ? requested : undefined
}

function readBrojsGlobalVersion(brojsGlobal: unknown, key: RemoteVersionKey): unknown {
  if (!brojsGlobal || typeof brojsGlobal !== 'object') return undefined
  const record = brojsGlobal as Record<string, unknown>
  const features = record.features as Record<string, Record<string, unknown> | undefined> | undefined
  const appFeatures = features?.['meetings-intake']
  if (appFeatures && key in appFeatures) return appFeatures[key]
  const config = record.config as Record<string, unknown> | undefined
  if (config && key in config) return config[key]
  if (key in record) return record[key]
  return undefined
}

export function resolveRemoteVersion(
  key: RemoteVersionKey,
  sources: { search?: string; feature?: unknown; brojsGlobal?: unknown } = {},
  fallback: string = DEFAULT_REMOTE_VERSION,
): string {
  let queryValue: string | null = null
  if (sources.search) {
    try {
      queryValue = new URLSearchParams(sources.search).get(key)
    } catch {
      queryValue = null
    }
  }
  return (
    requestedRemoteVersion(queryValue, key) ??
    requestedRemoteVersion(sources.feature, key) ??
    requestedRemoteVersion(readBrojsGlobalVersion(sources.brojsGlobal, key), key) ??
    fallback
  )
}

export type ReleaseOptions = {
  local?: boolean
  brojs?: boolean
  boardVersion?: unknown
  protocolVersion?: unknown
  followupVersion?: unknown
}

export function configureRelease(localOrOptions: boolean | ReleaseOptions, requestedBoard?: unknown) {
  if (typeof localOrOptions === 'object' && localOrOptions !== null) {
    sandbox = Boolean(localOrOptions.local)
    brojsHost = localOrOptions.brojs ?? isBrojsHost()
    boardVersion = requestedRemoteVersion(localOrOptions.boardVersion, 'boardVersion') ?? DEFAULT_BOARD_VERSION
    protocolVersion = requestedRemoteVersion(localOrOptions.protocolVersion, 'protocolVersion') ?? DEFAULT_REMOTE_VERSION
    followupVersion = requestedRemoteVersion(localOrOptions.followupVersion, 'followupVersion') ?? DEFAULT_REMOTE_VERSION
    return
  }
  sandbox = Boolean(localOrOptions)
  brojsHost = isBrojsHost()
  boardVersion = requestedRemoteVersion(requestedBoard, 'boardVersion') ?? DEFAULT_BOARD_VERSION
  protocolVersion = DEFAULT_REMOTE_VERSION
  followupVersion = DEFAULT_REMOTE_VERSION
}

export function remoteModuleUrl(app: RemoteApp, requested?: unknown, fallback: string = DEFAULT_REMOTE_VERSION): string {
  const version = requestedRemoteVersion(requested, REMOTE_VERSION_KEYS[app]) ?? fallback
  return `${CDN}/${REMOTE_APP_NAMES[app]}/${version}/index.js`
}

export function boardModuleUrl(requested: unknown, fallback: string = DEFAULT_BOARD_VERSION): string {
  return remoteModuleUrl('board', requested, fallback)
}

type RouteLocation = { pathname: string; search: string; hash?: string }
export function readRoute(current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  if (!hashMode) return current.pathname + current.search
  return current.hash?.startsWith('#/') ? current.hash.slice(1) : (sandbox ? '/meetings' : '/protocols')
}

export function routeHref(path: string, current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  return hashMode ? `${current.pathname}${current.search}#${path}` : path
}

import { BROJS_HOSTS, isBrojsHost as isUiBrojsHost, resolveSafeApiBaseUrl } from '@replica/ui/runtime'

export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const SERVER_API_BASE = `${SERVER_WORKSPACE}/api`
export const CDN = 'https://static.brojs.ru'
export { BROJS_HOSTS }

const SAFE_VERSION_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/

export type RemoteApp = 'protocol' | 'board' | 'followup'

export type HostLocation = {
  origin?: string
  hostname?: string
  pathname?: string
  search?: string
  hash?: string
}

export type RouteLocation = { pathname: string; search: string; hash?: string }

export const REMOTE_APP_NAMES: Record<RemoteApp, string> = {
  protocol: 'meetings-protocol',
  board: 'meetings-board',
  followup: 'meetings-followup',
}

export function defaultModuleUrls(): Record<RemoteApp, string> {
  const url = (app: RemoteApp) => `${CDN}/${REMOTE_APP_NAMES[app]}/develop/index.js`
  return { protocol: url('protocol'), board: url('board'), followup: url('followup') }
}

function getCurrentLocation(): HostLocation | undefined {
  return typeof window !== 'undefined' ? window.location : undefined
}

function getCurrentBrojsGlobal(): unknown {
  return typeof window !== 'undefined'
    ? (window as Window & { __brojs__?: unknown }).__brojs__
    : undefined
}

export function isBrojsHost(current: HostLocation | undefined = getCurrentLocation()): boolean {
  if (!current) return false
  return isUiBrojsHost(current)
}

export function isSandboxRequested(current: HostLocation | undefined = getCurrentLocation()): boolean {
  if (!current?.search) return false
  try {
    const value = new URLSearchParams(current.search).get('sandbox')
    return value === '1' || value === 'true'
  } catch {
    return false
  }
}

export function resolveApiBaseUrl(current: HostLocation | undefined = getCurrentLocation()): string {
  return isBrojsHost(current) ? SERVER_API_BASE : '/api'
}

function readBrojsGlobalConfig(brojsGlobal: unknown, key: string): unknown {
  if (!brojsGlobal || typeof brojsGlobal !== 'object') return undefined
  const config = (brojsGlobal as Record<string, unknown>).config as Record<string, unknown> | undefined
  return config && typeof config === 'object' && key in config ? config[key] : undefined
}

const INVALID_API_BASE = '__invalid_api_base__'

export function sanitizeConfiguredApiBaseUrl(value: unknown): string | undefined {
  const resolved = resolveSafeApiBaseUrl(value, INVALID_API_BASE, {
    allowedOrigins: [SERVER_WORKSPACE],
    allowLocalHttp: false,
    allowBrojsHosts: false,
  })
  return resolved === INVALID_API_BASE ? undefined : resolved
}

export function resolveConfiguredApiBaseUrl(
  configValue?: unknown,
  currentLocation: HostLocation | undefined = getCurrentLocation(),
  brojsGlobal: unknown = getCurrentBrojsGlobal(),
): string {
  const rawConfig =
    configValue &&
    typeof configValue === 'object' &&
    'getConfigValue' in configValue &&
    typeof (configValue as { getConfigValue?: unknown }).getConfigValue === 'function'
      ? (configValue as { getConfigValue: (key: string) => unknown }).getConfigValue('meetings-intake.api')
      : configValue
  return (
    sanitizeConfiguredApiBaseUrl(rawConfig) ??
    sanitizeConfiguredApiBaseUrl(readBrojsGlobalConfig(brojsGlobal, 'meetings-intake.api')) ??
    resolveApiBaseUrl(currentLocation)
  )
}

function isSafeVersion(value: unknown): value is string {
  return typeof value === 'string' && SAFE_VERSION_RE.test(value) && !value.includes('..')
}

export function validateModuleUrl(app: RemoteApp, value: unknown): string | undefined {
  if (typeof value !== 'string' || !value || value.trim() !== value || /[\s\r\n]/.test(value)) return
  const local = `/modules/${app}/`
  if (value === local + 'index.js') return value
  if (value.startsWith(local)) {
    if (!value.endsWith('/index.js')) return
    const version = value.slice(local.length, -'/index.js'.length)
    return isSafeVersion(version) ? value : undefined
  }
  if (value.startsWith('/') || value.includes('..')) return
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash) {
      return
    }
    const prefix = `/${REMOTE_APP_NAMES[app]}/`
    if (!parsed.pathname.startsWith(prefix) || !parsed.pathname.endsWith('/index.js')) return
    const version = parsed.pathname.slice(prefix.length, -'/index.js'.length)
    if (!isSafeVersion(version)) return
    return `${parsed.origin}${parsed.pathname}` === value ? value : undefined
  } catch {
    return
  }
}

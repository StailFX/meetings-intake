import { BROJS_HOSTS, isBrojsHost as isUiBrojsHost, resolveSafeApiBaseUrl } from '@replica/ui/runtime'
import {
  CDN,
  REMOTE_APP_NAMES,
  defaultModuleUrls,
  validateModuleUrl,
  type RemoteApp,
} from './moduleUrls'

export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const SERVER_API_BASE = `${SERVER_WORKSPACE}/api`
export { BROJS_HOSTS, CDN, REMOTE_APP_NAMES, defaultModuleUrls, validateModuleUrl, type RemoteApp }

export type HostLocation = {
  origin?: string
  hostname?: string
  pathname?: string
  search?: string
  hash?: string
}

export type RouteLocation = { pathname: string; search: string; hash?: string }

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

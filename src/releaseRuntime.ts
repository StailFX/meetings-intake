import {
  getWindowLocation,
  type AppConfig,
  type HostedSettings,
  type ReleaseOptions,
} from './runtime/appConfig'
import {
  DEFAULT_FEATURE_FLAGS as _DEFAULT_FEATURE_FLAGS,
  applyQueryFeatureOverrides,
  resolveBooleanFeature as _resolveBooleanFeature,
  resolveFeatureFlags as _resolveFeatureFlags,
  resolveQueryBoolean as _resolveQueryBoolean,
  type BooleanFeatureSources,
  type FeatureFlagKey,
  type FeatureFlags,
  type VirtualFeatureReader,
} from './runtime/featureFlags'
import { mergeHostedSettings, resolveConfiguredModuleUrls } from './runtime/fireSettings'
import {
  CDN as _CDN,
  SERVER_API_BASE as _SERVER_API_BASE,
  SERVER_WORKSPACE as _SERVER_WORKSPACE,
  defaultModuleUrls,
  isBrojsHost as _isBrojsHost,
  isSandboxRequested as _isSandboxRequested,
  resolveApiBaseUrl as _resolveApiBaseUrl,
  resolveConfiguredApiBaseUrl as _resolveConfiguredApiBaseUrl,
  sanitizeConfiguredApiBaseUrl,
  type HostLocation,
  type RemoteApp,
  type RouteLocation,
} from './runtime/urlValidation'

export const SERVER_WORKSPACE = _SERVER_WORKSPACE
export const SERVER_API_BASE = _SERVER_API_BASE
export const CDN = _CDN
export const DEFAULT_FEATURE_FLAGS = _DEFAULT_FEATURE_FLAGS

export const isBrojsHost = _isBrojsHost
export const isSandboxRequested = _isSandboxRequested
export const resolveApiBaseUrl = _resolveApiBaseUrl
export const resolveConfiguredApiBaseUrl = _resolveConfiguredApiBaseUrl
export const resolveQueryBoolean = _resolveQueryBoolean
export const resolveBooleanFeature = _resolveBooleanFeature
export const resolveFeatureFlags = _resolveFeatureFlags

export type {
  AppConfig,
  BooleanFeatureSources,
  FeatureFlagKey,
  FeatureFlags,
  HostedSettings,
  ReleaseOptions,
  RemoteApp,
  RouteLocation,
  VirtualFeatureReader,
}

export let sandbox = false
export let brojsHost = false
export let configuredApiBaseUrl: string | undefined = undefined
export let configuredModuleUrls = defaultModuleUrls()
export let featureFlags: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS }
export let configuredApp: Readonly<AppConfig> = {}

export function getEffectiveApiBaseUrl(
  currentLocation: HostLocation | undefined = getWindowLocation(),
): string {
  return configuredApiBaseUrl ?? resolveConfiguredApiBaseUrl(undefined, currentLocation)
}

export function useHashRouting(local = sandbox, hostedOnBrojs = brojsHost): boolean {
  return local || hostedOnBrojs
}

export function getEffectiveFeatureFlags(search?: string): FeatureFlags {
  const effectiveSearch = search ?? getWindowLocation()?.search
  if (!effectiveSearch) return { ...featureFlags }
  return applyQueryFeatureOverrides(featureFlags, effectiveSearch)
}

export function withHostedSettings(defaults: ReleaseOptions, host: HostedSettings): ReleaseOptions {
  return mergeHostedSettings(defaults, host)
}

export function configureRelease(options: boolean | ReleaseOptions) {
  const settings = typeof options === 'boolean' ? { local: options } : options
  configuredApp = { ...settings.appConfig }
  sandbox = Boolean(settings.local)
  brojsHost = settings.brojs ?? isBrojsHost()
  configuredApiBaseUrl = sanitizeConfiguredApiBaseUrl(settings.apiBaseUrl)
  configuredModuleUrls = resolveConfiguredModuleUrls(defaultModuleUrls(), settings.moduleUrls)
  featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...settings.featureFlags }
}

export function readRoute(current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  if (!hashMode) return current.pathname + current.search
  return current.hash?.startsWith('#/') ? current.hash.slice(1) : (sandbox ? '/meetings' : '/protocols')
}

export function routeHref(path: string, current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  return hashMode ? `${current.pathname}${current.search}#${path}` : path
}

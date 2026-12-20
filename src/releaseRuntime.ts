export const SERVER_WORKSPACE = 'https://replica.readmepls.ru'
export const SERVER_API_BASE = `${SERVER_WORKSPACE}/api`
export const CDN = 'https://static.brojs.ru'

const BROJS_HOSTS = new Set(['ift-1.brojs.ru', 'static.brojs.ru'])
const SAFE_VERSION_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/

export type RemoteApp = 'protocol' | 'board' | 'followup'
export type FeatureFlagKey = 'auth' | 'agenda' | 'followup' | 'demoSeed' | 'aiParse' | 'monetization' | 'trackerCopy' | 'landing'

export type FeatureFlags = Record<FeatureFlagKey, boolean>

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  landing: true,
  auth: false,
  agenda: true,
  followup: true,
  demoSeed: true,
  aiParse: true,
  monetization: true,
  trackerCopy: true,
}

const REMOTE_APP_NAMES: Record<RemoteApp, string> = {
  protocol: 'meetings-protocol',
  board: 'meetings-board',
  followup: 'meetings-followup',
}

function defaultModuleUrls(): Record<RemoteApp, string> {
  const url = (app: RemoteApp) => `${CDN}/${REMOTE_APP_NAMES[app]}/develop/index.js`
  return { protocol: url('protocol'), board: url('board'), followup: url('followup') }
}

export let sandbox = false
export let brojsHost = false
export let configuredApiBaseUrl: string | undefined = undefined
export let configuredNavigationBase: string | undefined = undefined
export let configuredModuleUrls = defaultModuleUrls()
export let featureFlags: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS }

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

function getWindowBrojsGlobal(): unknown {
  return typeof window !== 'undefined'
    ? (window as Window & { __brojs__?: unknown }).__brojs__
    : undefined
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

function readBrojsGlobalConfig(brojsGlobal: unknown, key: string): unknown {
  if (!brojsGlobal || typeof brojsGlobal !== 'object') return undefined
  const record = brojsGlobal as Record<string, unknown>
  const config = record.config as Record<string, unknown> | undefined
  if (config && typeof config === 'object' && key in config) return config[key]
  return undefined
}

function readBrojsGlobalFeature(brojsGlobal: unknown, key: string, appName?: string): unknown {
  if (!brojsGlobal || typeof brojsGlobal !== 'object') return undefined
  const record = brojsGlobal as Record<string, unknown>
  const features = record.features as Record<string, Record<string, unknown> | undefined> | undefined
  if (appName && features?.[appName] && key in features[appName]!) {
    return features[appName]![key]
  }
  const intakeFeatures = features?.['meetings-intake']
  if (intakeFeatures && key in intakeFeatures) return intakeFeatures[key]
  return undefined
}

function sanitizeConfiguredApiBaseUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed || /[\s\r\n]/.test(trimmed)) return undefined
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('..') || /[\\?#]/.test(trimmed)) return undefined
    const stripped = trimmed.replace(/\/+$/, '')
    return stripped || '/'
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return undefined
    if (parsed.origin !== SERVER_WORKSPACE) return undefined
    if (parsed.pathname.includes('..') || parsed.search || parsed.hash) return undefined
    const cleanPath = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${cleanPath}`
  } catch {
    return undefined
  }
}

export function resolveConfiguredApiBaseUrl(
  configValue?: unknown,
  currentLocation: HostLocation | undefined = getWindowLocation(),
  brojsGlobal: unknown = getWindowBrojsGlobal(),
): string {
  const rawConfig =
    configValue &&
    typeof configValue === 'object' &&
    'getConfigValue' in configValue &&
    typeof (configValue as { getConfigValue?: unknown }).getConfigValue === 'function'
      ? (configValue as { getConfigValue: (key: string) => unknown }).getConfigValue('meetings-intake.api')
      : configValue
  const explicit = sanitizeConfiguredApiBaseUrl(rawConfig)
  if (explicit) return explicit
  const fromGlobal = sanitizeConfiguredApiBaseUrl(readBrojsGlobalConfig(brojsGlobal, 'meetings-intake.api'))
  if (fromGlobal) return fromGlobal
  return resolveApiBaseUrl(currentLocation)
}

export function getEffectiveApiBaseUrl(currentLocation: HostLocation | undefined = getWindowLocation()): string {
  return configuredApiBaseUrl ?? resolveConfiguredApiBaseUrl(undefined, currentLocation)
}

export function useHashRouting(local = sandbox, hostedOnBrojs = brojsHost): boolean {
  return local || hostedOnBrojs
}

function isSafeVersion(value: unknown): value is string {
  return typeof value === 'string' && SAFE_VERSION_RE.test(value) && !value.includes('..')
}

function parseBooleanPrimitive(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') {
    if (value === 0) return false
    if (value === 1) return true
    return undefined
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'false' || normalized === '0' || normalized === 'off' || normalized === 'no') {
      return false
    }
    if (normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes') {
      return true
    }
  }
  return undefined
}

function parseBooleanFeatureValue(raw: unknown): boolean | undefined {
  const primitive = parseBooleanPrimitive(raw)
  if (primitive !== undefined) return primitive
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.on === false) return false
    if (obj.value !== undefined && obj.value !== null && obj.value !== '') {
      const parsedValue = parseBooleanPrimitive(obj.value)
      if (parsedValue !== undefined) return parsedValue
    }
    if (obj.on === true) return true
  }
  return undefined
}

export function resolveQueryBoolean(search: string | undefined, key: string): boolean | undefined {
  if (!search) return undefined
  try {
    const value = new URLSearchParams(search).get(`ff_${key}`)
    if (value === null) return undefined
    return parseBooleanPrimitive(value)
  } catch {
    return undefined
  }
}

export type BooleanFeatureSources = {
  search?: string
  feature?: unknown
  brojsGlobal?: unknown
  appName?: string
}

export function resolveBooleanFeature(
  key: string,
  sources: BooleanFeatureSources = {},
  defaultValue = true,
): boolean {
  const fromQuery = resolveQueryBoolean(sources.search, key)
  if (fromQuery !== undefined) return fromQuery

  const fromFeature = parseBooleanFeatureValue(sources.feature)
  if (fromFeature !== undefined) return fromFeature

  const fromGlobal = parseBooleanFeatureValue(
    readBrojsGlobalFeature(sources.brojsGlobal, key, sources.appName),
  )
  if (fromGlobal !== undefined) return fromGlobal

  return defaultValue
}

export type VirtualFeatureReader = {
  getFeatureValue?: (app: string, key: string, fallback?: unknown) => unknown
  getFeatures?: (app: string) => Record<string, unknown> | undefined
}

function readVirtualFeature(reader: VirtualFeatureReader | undefined, app: string, key: string): unknown {
  const direct = reader?.getFeatureValue?.(app, key)
  if (direct !== undefined) return direct
  const all = reader?.getFeatures?.(app)
  if (all && typeof all === 'object' && key in all) return all[key]
  return undefined
}

function hasAppFeatureMap(reader: VirtualFeatureReader | undefined, app: string): boolean {
  const all = reader?.getFeatures?.(app)
  return Boolean(all && typeof all === 'object' && !Array.isArray(all))
}

function readBrojsProductFeature(
  reader: VirtualFeatureReader | undefined,
  key: string,
  apps: readonly string[],
): unknown {
  let resolved: unknown
  for (const app of apps) {
    const raw = readVirtualFeature(reader, app, key)
    const parsed = parseBooleanFeatureValue(raw)
    if (parsed === false) return false
    if (raw !== undefined) {
      if (resolved === undefined) resolved = raw
      continue
    }
    // BroJS omits unchecked feature keys from features[app] instead of emitting { on: false }.
    if (hasAppFeatureMap(reader, app)) return false
  }
  return resolved
}

export function resolveFeatureFlags(
  sources: {
    search?: string
    config?: VirtualFeatureReader
    brojsGlobal?: unknown
  } = {},
): FeatureFlags {
  const { search, config, brojsGlobal } = sources
  return {
    landing: resolveBooleanFeature('landing', {
      search,
      feature: readVirtualFeature(config, 'meetings-intake', 'landing'),
      brojsGlobal,
    }),
    auth: resolveBooleanFeature('auth', {
      search,
      feature: readVirtualFeature(config, 'meetings-intake', 'auth'),
      brojsGlobal,
    }, false),
    agenda: resolveBooleanFeature('agenda', {
      search,
      feature: readBrojsProductFeature(config, 'agenda', ['meetings-intake']),
      brojsGlobal,
    }),
    followup: resolveBooleanFeature('followup', {
      search,
      feature: readBrojsProductFeature(config, 'followup', ['meetings-intake']),
      brojsGlobal,
    }),
    demoSeed: resolveBooleanFeature('demoSeed', {
      search,
      feature: readVirtualFeature(config, 'meetings-intake', 'demoSeed'),
      brojsGlobal,
    }),
    aiParse: resolveBooleanFeature('aiParse', {
      search,
      feature: readBrojsProductFeature(config, 'aiParse', ['meetings-protocol', 'meetings-intake']),
      brojsGlobal,
      appName: 'meetings-protocol',
    }),
    monetization: resolveBooleanFeature('monetization', {
      search,
      feature: readBrojsProductFeature(config, 'monetization', ['meetings-followup', 'meetings-intake']),
      brojsGlobal,
      appName: 'meetings-followup',
    }),
    trackerCopy: resolveBooleanFeature('trackerCopy', {
      search,
      feature: readBrojsProductFeature(config, 'trackerCopy', ['meetings-board', 'meetings-intake']),
      brojsGlobal,
      appName: 'meetings-board',
    }),
  }
}

export function getEffectiveFeatureFlags(search?: string): FeatureFlags {
  const effectiveSearch = search ?? getWindowLocation()?.search
  if (!effectiveSearch) return { ...featureFlags }
  return {
    landing: resolveQueryBoolean(effectiveSearch, 'landing') ?? featureFlags.landing,
    auth: resolveQueryBoolean(effectiveSearch, 'auth') ?? featureFlags.auth,
    agenda: resolveQueryBoolean(effectiveSearch, 'agenda') ?? featureFlags.agenda,
    followup: resolveQueryBoolean(effectiveSearch, 'followup') ?? featureFlags.followup,
    demoSeed: resolveQueryBoolean(effectiveSearch, 'demoSeed') ?? featureFlags.demoSeed,
    aiParse: resolveQueryBoolean(effectiveSearch, 'aiParse') ?? featureFlags.aiParse,
    monetization: resolveQueryBoolean(effectiveSearch, 'monetization') ?? featureFlags.monetization,
    trackerCopy: resolveQueryBoolean(effectiveSearch, 'trackerCopy') ?? featureFlags.trackerCopy,
  }
}

function moduleUrl(app: RemoteApp, value: unknown): string | undefined {
  if (typeof value !== 'string') return
  const local = `/modules/${app}/`
  if (value === local + 'index.js') return value
  const prefix = value.startsWith(local) ? local : `${CDN}/${REMOTE_APP_NAMES[app]}/`
  if (!value.startsWith(prefix) || !value.endsWith('/index.js')) return
  const version = value.slice(prefix.length, -'/index.js'.length)
  return isSafeVersion(version) ? value : undefined
}

export type AppConfig = {
  workspaceName?: string
  defaultTimezone?: string
  defaultProvider?: 'deterministic' | 'gigachat'
  freeLimit?: number
  teamLimit?: number
  teamPrice?: number
  upcomingDays?: number
}

export let configuredApp: Readonly<AppConfig> = {}

export type ReleaseOptions = {
  local?: boolean
  brojs?: boolean
  apiBaseUrl?: unknown
  navigationBase?: unknown
  moduleUrls?: Partial<Record<RemoteApp, unknown>>
  appConfig?: AppConfig
  featureFlags?: Partial<FeatureFlags>
}

export type HostedSettings = {
  apiBaseUrl?: string
  moduleUrls?: Partial<Record<RemoteApp, string>>
  appConfig?: AppConfig
  featureFlags?: Partial<FeatureFlags>
}

export function withHostedSettings(defaults: ReleaseOptions, host: HostedSettings): ReleaseOptions {
  const moduleUrls = { ...defaults.moduleUrls }
  for (const app of Object.keys(REMOTE_APP_NAMES) as RemoteApp[]) {
    const url = moduleUrl(app, host.moduleUrls?.[app])
    if (url) moduleUrls[app] = url
  }
  const flags = { ...defaults.featureFlags }
  for (const key of Object.keys(DEFAULT_FEATURE_FLAGS) as FeatureFlagKey[]) {
    const value = host.featureFlags?.[key]
    if (typeof value === 'boolean') flags[key] = value
  }
  return {
    ...defaults,
    brojs: true,
    apiBaseUrl: sanitizeConfiguredApiBaseUrl(host.apiBaseUrl) ?? defaults.apiBaseUrl,
    moduleUrls,
    appConfig: { ...defaults.appConfig, ...host.appConfig },
    featureFlags: flags,
  }
}

export function configureRelease(options: boolean | ReleaseOptions) {
  const settings = typeof options === 'boolean' ? { local: options } : options
  configuredApp = { ...settings.appConfig }
  sandbox = Boolean(settings.local)
  brojsHost = settings.brojs ?? isBrojsHost()
  configuredApiBaseUrl = sanitizeConfiguredApiBaseUrl(settings.apiBaseUrl)
  configuredNavigationBase = typeof settings.navigationBase === 'string'
    ? settings.navigationBase.trim() || undefined
    : undefined
  configuredModuleUrls = defaultModuleUrls()
  for (const app of Object.keys(REMOTE_APP_NAMES) as RemoteApp[]) {
    const url = moduleUrl(app, settings.moduleUrls?.[app])
    if (url) configuredModuleUrls[app] = url
  }
  featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...settings.featureFlags }
}

export type RouteLocation = { pathname: string; search: string; hash?: string }
export function readRoute(current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  if (!hashMode) return current.pathname + current.search
  return current.hash?.startsWith('#/') ? current.hash.slice(1) : (sandbox ? '/meetings' : '/protocols')
}

export function routeHref(path: string, current: RouteLocation = window.location, local?: boolean) {
  const hashMode = local !== undefined ? local : useHashRouting()
  return hashMode ? `${current.pathname}${current.search}#${path}` : path
}

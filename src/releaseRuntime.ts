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

export type FeatureFlagKey = 'auth' | 'agenda' | 'followup' | 'demoSeed' | 'aiParse' | 'monetization' | 'trackerCopy'

export type FeatureFlags = Record<FeatureFlagKey, boolean>

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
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
export let configuredApiBaseUrl: string | undefined = undefined
export let configuredNavigationBase: string | undefined = undefined
export let configuredModuleUrls: Record<RemoteApp, string> = {
  protocol: `${CDN}/${REMOTE_APP_NAMES.protocol}/${DEFAULT_REMOTE_VERSION}/index.js`,
  board: `${CDN}/${REMOTE_APP_NAMES.board}/${DEFAULT_BOARD_VERSION}/index.js`,
  followup: `${CDN}/${REMOTE_APP_NAMES.followup}/${DEFAULT_REMOTE_VERSION}/index.js`,
}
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
    auth: resolveQueryBoolean(effectiveSearch, 'auth') ?? featureFlags.auth,
    agenda: resolveQueryBoolean(effectiveSearch, 'agenda') ?? featureFlags.agenda,
    followup: resolveQueryBoolean(effectiveSearch, 'followup') ?? featureFlags.followup,
    demoSeed: resolveQueryBoolean(effectiveSearch, 'demoSeed') ?? featureFlags.demoSeed,
    aiParse: resolveQueryBoolean(effectiveSearch, 'aiParse') ?? featureFlags.aiParse,
    monetization: resolveQueryBoolean(effectiveSearch, 'monetization') ?? featureFlags.monetization,
    trackerCopy: resolveQueryBoolean(effectiveSearch, 'trackerCopy') ?? featureFlags.trackerCopy,
  }
}

function sanitizeConfiguredModuleUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed || /[\s\r\n]/.test(trimmed) || trimmed.includes('..')) return undefined
  if (trimmed.startsWith('/modules/')) {
    if (trimmed.startsWith('//') || !trimmed.endsWith('.js')) return undefined
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return undefined
    if (parsed.origin !== CDN) return undefined
    if (!parsed.pathname.endsWith('.js') || parsed.pathname.includes('..')) return undefined
    if (parsed.search || parsed.hash) return undefined
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return undefined
  }
}

export type ModuleUrlSources = {
  search?: string
  feature?: unknown
  configUrl?: unknown
  getConfigValue?: (key: string) => unknown
  brojsGlobal?: unknown
  fallbackVersion?: string
}

export function resolveConfiguredModuleUrl(app: RemoteApp, sources: ModuleUrlSources = {}): string {
  const versionKey = REMOTE_VERSION_KEYS[app]
  const configKey = `meetings-intake.module.${app}`

  let queryValue: string | null = null
  if (sources.search) {
    try {
      queryValue = new URLSearchParams(sources.search).get(versionKey)
    } catch {
      queryValue = null
    }
  }
  const safeQueryVersion = requestedRemoteVersion(queryValue, versionKey)
  if (safeQueryVersion) {
    return remoteModuleUrl(app, safeQueryVersion)
  }

  const safeFeatureVersion =
    requestedRemoteVersion(sources.feature, versionKey) ??
    requestedRemoteVersion(readBrojsGlobalFeature(sources.brojsGlobal, versionKey), versionKey)
  if (safeFeatureVersion) {
    return remoteModuleUrl(app, safeFeatureVersion)
  }

  const rawConfigUrl =
    sources.configUrl !== undefined
      ? sources.configUrl
      : sources.getConfigValue?.(configKey)
  const safeConfigUrl =
    sanitizeConfiguredModuleUrl(rawConfigUrl) ??
    sanitizeConfiguredModuleUrl(readBrojsGlobalConfig(sources.brojsGlobal, configKey))
  if (safeConfigUrl) {
    return safeConfigUrl
  }

  return remoteModuleUrl(app, undefined, sources.fallbackVersion ?? DEFAULT_REMOTE_VERSION)
}

export type ReleaseOptions = {
  local?: boolean
  brojs?: boolean
  boardVersion?: unknown
  protocolVersion?: unknown
  followupVersion?: unknown
  apiBaseUrl?: unknown
  navigationBase?: unknown
  moduleUrls?: Partial<Record<RemoteApp, unknown>>
  featureFlags?: Partial<FeatureFlags>
}

export type HostedSettings = {
  apiBaseUrl?: string
  moduleUrls?: Partial<Record<RemoteApp, string>>
  featureFlags?: Partial<FeatureFlags>
}

export function withHostedSettings(defaults: ReleaseOptions, host: HostedSettings): ReleaseOptions {
  const moduleUrls = { ...defaults.moduleUrls }
  for (const app of Object.keys(REMOTE_APP_NAMES) as RemoteApp[]) {
    const url = sanitizeConfiguredModuleUrl(host.moduleUrls?.[app])
    if (!url) continue
    const prefix = url.startsWith('/') ? '/modules/' + app + '/' : CDN + '/' + REMOTE_APP_NAMES[app] + '/'
    if (!url.startsWith(prefix)) continue
    const parts = url.slice(prefix.length).split('/')
    if (parts.pop() !== 'index.js') continue
    if ((parts.length === 1 && isSafeVersion(parts[0])) || (parts.length === 0 && url.startsWith('/'))) {
      moduleUrls[app] = url
    }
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
    featureFlags: flags,
  }
}

export function configureRelease(localOrOptions: boolean | ReleaseOptions, requestedBoard?: unknown) {
  if (typeof localOrOptions === 'object' && localOrOptions !== null) {
    sandbox = Boolean(localOrOptions.local)
    brojsHost = localOrOptions.brojs ?? isBrojsHost()
    boardVersion = requestedRemoteVersion(localOrOptions.boardVersion, 'boardVersion') ?? DEFAULT_BOARD_VERSION
    protocolVersion = requestedRemoteVersion(localOrOptions.protocolVersion, 'protocolVersion') ?? DEFAULT_REMOTE_VERSION
    followupVersion = requestedRemoteVersion(localOrOptions.followupVersion, 'followupVersion') ?? DEFAULT_REMOTE_VERSION
    configuredApiBaseUrl = sanitizeConfiguredApiBaseUrl(localOrOptions.apiBaseUrl)
    configuredNavigationBase =
      typeof localOrOptions.navigationBase === 'string' && localOrOptions.navigationBase.trim()
        ? localOrOptions.navigationBase.trim()
        : undefined
    configuredModuleUrls = {
      protocol:
        sanitizeConfiguredModuleUrl(localOrOptions.moduleUrls?.protocol) ??
        remoteModuleUrl('protocol', protocolVersion, DEFAULT_REMOTE_VERSION),
      board:
        sanitizeConfiguredModuleUrl(localOrOptions.moduleUrls?.board) ??
        boardModuleUrl(boardVersion, DEFAULT_BOARD_VERSION),
      followup:
        sanitizeConfiguredModuleUrl(localOrOptions.moduleUrls?.followup) ??
        remoteModuleUrl('followup', followupVersion, DEFAULT_REMOTE_VERSION),
    }
    featureFlags = {
      ...DEFAULT_FEATURE_FLAGS,
      ...(localOrOptions.featureFlags ?? {}),
    }
    return
  }
  sandbox = Boolean(localOrOptions)
  brojsHost = isBrojsHost()
  boardVersion = requestedRemoteVersion(requestedBoard, 'boardVersion') ?? DEFAULT_BOARD_VERSION
  protocolVersion = DEFAULT_REMOTE_VERSION
  followupVersion = DEFAULT_REMOTE_VERSION
  configuredApiBaseUrl = undefined
  configuredNavigationBase = undefined
  configuredModuleUrls = {
    protocol: remoteModuleUrl('protocol', protocolVersion, DEFAULT_REMOTE_VERSION),
    board: boardModuleUrl(boardVersion, DEFAULT_BOARD_VERSION),
    followup: remoteModuleUrl('followup', followupVersion, DEFAULT_REMOTE_VERSION),
  }
  featureFlags = { ...DEFAULT_FEATURE_FLAGS }
}

export function remoteModuleUrl(app: RemoteApp, requested?: unknown, fallback: string = DEFAULT_REMOTE_VERSION): string {
  const version = requestedRemoteVersion(requested, REMOTE_VERSION_KEYS[app]) ?? fallback
  return `${CDN}/${REMOTE_APP_NAMES[app]}/${version}/index.js`
}

export function boardModuleUrl(requested: unknown, fallback: string = DEFAULT_BOARD_VERSION): string {
  return remoteModuleUrl('board', requested, fallback)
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

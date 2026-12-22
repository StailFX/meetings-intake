import { parseBooleanFeatureValue } from '@replica/ui/runtime'

export type FeatureFlagKey =
  | 'auth'
  | 'agenda'
  | 'followup'
  | 'demoSeed'
  | 'aiParse'
  | 'monetization'
  | 'trackerCopy'
  | 'landing'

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

export type BooleanFeatureSources = {
  search?: string
  feature?: unknown
  brojsGlobal?: unknown
  appName?: string
}

export type VirtualFeatureReader = {
  getFeatureValue?: (app: string, key: string, fallback?: unknown) => unknown
  getFeatures?: (app: string) => Record<string, unknown> | undefined
}

function readBrojsGlobalFeature(brojsGlobal: unknown, key: string, appName?: string): unknown {
  if (!brojsGlobal || typeof brojsGlobal !== 'object') return undefined
  const features = (brojsGlobal as Record<string, unknown>).features as
    | Record<string, Record<string, unknown> | undefined>
    | undefined
  const appFeatures = appName ? features?.[appName] : undefined
  if (appFeatures && key in appFeatures) return appFeatures[key]
  const intakeFeatures = features?.['meetings-intake']
  if (intakeFeatures && key in intakeFeatures) return intakeFeatures[key]
  return undefined
}

export function resolveQueryBoolean(search: string | undefined, key: string): boolean | undefined {
  if (!search) return undefined
  try {
    const value = new URLSearchParams(search).get(`ff_${key}`)
    return value === null ? undefined : parseBooleanFeatureValue(value)
  } catch {
    return undefined
  }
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

function readVirtualFeature(reader: VirtualFeatureReader | undefined, app: string, key: string): unknown {
  const direct = reader?.getFeatureValue?.(app, key)
  if (direct !== undefined) return direct
  const all = reader?.getFeatures?.(app)
  return all && typeof all === 'object' && key in all ? all[key] : undefined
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
  sources: { search?: string; config?: VirtualFeatureReader; brojsGlobal?: unknown } = {},
): FeatureFlags {
  const { search, config, brojsGlobal } = sources
  const direct = (key: FeatureFlagKey, defaultVal = true) =>
    resolveBooleanFeature(key, { search, feature: readVirtualFeature(config, 'meetings-intake', key), brojsGlobal }, defaultVal)
  const product = (key: FeatureFlagKey, apps: readonly string[], appName?: string) =>
    resolveBooleanFeature(key, { search, feature: readBrojsProductFeature(config, key, apps), brojsGlobal, appName })

  return {
    landing: direct('landing'),
    auth: direct('auth', false),
    agenda: product('agenda', ['meetings-intake']),
    followup: product('followup', ['meetings-intake']),
    demoSeed: direct('demoSeed'),
    aiParse: product('aiParse', ['meetings-protocol', 'meetings-intake'], 'meetings-protocol'),
    monetization: product('monetization', ['meetings-followup', 'meetings-intake'], 'meetings-followup'),
    trackerCopy: product('trackerCopy', ['meetings-board', 'meetings-intake'], 'meetings-board'),
  }
}

export function applyQueryFeatureOverrides(base: FeatureFlags, search: string): FeatureFlags {
  return {
    landing: resolveQueryBoolean(search, 'landing') ?? base.landing,
    auth: resolveQueryBoolean(search, 'auth') ?? base.auth,
    agenda: resolveQueryBoolean(search, 'agenda') ?? base.agenda,
    followup: resolveQueryBoolean(search, 'followup') ?? base.followup,
    demoSeed: resolveQueryBoolean(search, 'demoSeed') ?? base.demoSeed,
    aiParse: resolveQueryBoolean(search, 'aiParse') ?? base.aiParse,
    monetization: resolveQueryBoolean(search, 'monetization') ?? base.monetization,
    trackerCopy: resolveQueryBoolean(search, 'trackerCopy') ?? base.trackerCopy,
  }
}

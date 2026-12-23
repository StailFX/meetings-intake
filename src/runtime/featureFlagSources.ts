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

export function readBrojsGlobalFeature(brojsGlobal: unknown, key: string, appName?: string): unknown {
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

export function readVirtualFeature(reader: VirtualFeatureReader | undefined, app: string, key: string): unknown {
  const direct = reader?.getFeatureValue?.(app, key)
  if (direct !== undefined) return direct
  const all = reader?.getFeatures?.(app)
  return all && typeof all === 'object' && key in all ? all[key] : undefined
}

function hasAppFeatureMap(reader: VirtualFeatureReader | undefined, app: string): boolean {
  const all = reader?.getFeatures?.(app)
  return Boolean(all && typeof all === 'object' && !Array.isArray(all))
}

export function readBrojsProductFeature(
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

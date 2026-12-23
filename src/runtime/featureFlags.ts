import { parseBooleanFeatureValue } from '@replica/ui/runtime'
import {
  DEFAULT_FEATURE_FLAGS,
  readBrojsGlobalFeature,
  readBrojsProductFeature,
  readVirtualFeature,
  resolveQueryBoolean,
  type BooleanFeatureSources,
  type FeatureFlagKey,
  type FeatureFlags,
  type VirtualFeatureReader,
} from './featureFlagSources'

export {
  DEFAULT_FEATURE_FLAGS,
  resolveQueryBoolean,
  type BooleanFeatureSources,
  type FeatureFlagKey,
  type FeatureFlags,
  type VirtualFeatureReader,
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

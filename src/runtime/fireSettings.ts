import type { HostedSettings, ReleaseOptions } from './appConfig'
import { DEFAULT_FEATURE_FLAGS, type FeatureFlagKey } from './featureFlags'
import {
  REMOTE_APP_NAMES,
  sanitizeConfiguredApiBaseUrl,
  validateModuleUrl,
  type RemoteApp,
} from './urlValidation'

export function mergeHostedSettings(defaults: ReleaseOptions, host: HostedSettings): ReleaseOptions {
  const moduleUrls = { ...defaults.moduleUrls }
  for (const app of Object.keys(REMOTE_APP_NAMES) as RemoteApp[]) {
    const url = validateModuleUrl(app, host.moduleUrls?.[app])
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

export function resolveConfiguredModuleUrls(
  defaults: Record<RemoteApp, string>,
  overrides?: Partial<Record<RemoteApp, unknown>>,
): Record<RemoteApp, string> {
  const resolved = { ...defaults }
  for (const app of Object.keys(REMOTE_APP_NAMES) as RemoteApp[]) {
    const url = validateModuleUrl(app, overrides?.[app])
    if (url) resolved[app] = url
  }
  return resolved
}
